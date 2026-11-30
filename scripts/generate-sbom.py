from __future__ import annotations

import argparse
import base64
import binascii
import json
import pathlib
import re
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "sbom"
HASH_ALGORITHMS = {
    "sha1": "SHA-1",
    "sha256": "SHA-256",
    "sha512": "SHA-512",
}
SPDX_ID = re.compile(r"^[A-Za-z0-9.+\-]+$")
SHA1_HEX = re.compile(r"^[0-9a-fA-F]{40}$")


def load_json(path: pathlib.Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def composer_purl(name: str, version: str | None) -> str:
    if version:
        return f"pkg:composer/{name}@{version}"
    return f"pkg:composer/{name}"


def npm_purl(name: str, version: str | None) -> str:
    encoded = quote(name, safe="/")
    if version:
        return f"pkg:npm/{encoded}@{version}"
    return f"pkg:npm/{encoded}"


def license_entries(value: object) -> list[dict]:
    values = []
    if isinstance(value, str):
        values = [value]
    elif isinstance(value, list):
        values = [item for item in value if isinstance(item, str)]
    entries = []
    for item in values:
        item = item.strip()
        if not item:
            continue
        if SPDX_ID.fullmatch(item):
            entries.append({"license": {"id": item}})
        else:
            entries.append({"license": {"name": item}})
    return entries


def hashes_from_integrity(integrity: object) -> list[dict]:
    if not isinstance(integrity, str):
        return []
    hashes = []
    for part in integrity.split():
        if "-" not in part:
            continue
        algorithm, encoded = part.split("-", 1)
        target = HASH_ALGORITHMS.get(algorithm)
        if not target:
            continue
        try:
            raw = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError):
            continue
        hashes.append({"alg": target, "content": raw.hex()})
    return sorted(hashes, key=lambda item: (item["alg"], item["content"]))


def hashes_from_shasum(shasum: object) -> list[dict]:
    if not isinstance(shasum, str) or not SHA1_HEX.fullmatch(shasum):
        return []
    return [{"alg": "SHA-1", "content": shasum.lower()}]


def external_references(urls: list[object], reference_type: str) -> list[dict]:
    seen = set()
    references = []
    for url in urls:
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            continue
        key = (reference_type, url)
        if key in seen:
            continue
        seen.add(key)
        references.append({"type": reference_type, "url": url})
    return sorted(references, key=lambda item: (item["type"], item["url"]))


def make_component(
    name: str,
    version: str | None,
    purl: str,
    licenses: list[dict],
    hashes: list[dict],
    references: list[dict],
    properties: list[dict],
) -> dict:
    component = {
        "type": "library",
        "bom-ref": purl,
        "name": name,
        "purl": purl,
    }
    if version:
        component["version"] = version
    if licenses:
        component["licenses"] = licenses
    if hashes:
        component["hashes"] = hashes
    if references:
        component["externalReferences"] = references
    if properties:
        component["properties"] = properties
    return component


def root_component(name: str, version: str | None, purl: str) -> dict:
    component = {
        "type": "application",
        "bom-ref": purl,
        "name": name,
        "purl": purl,
    }
    if version:
        component["version"] = version
    return component


def composer_bom() -> tuple[dict, dict]:
    lock = load_json(ROOT / "backend" / "composer.lock")
    manifest = load_json(ROOT / "backend" / "composer.json")
    packages = []
    for group, is_dev in (("packages", False), ("packages-dev", True)):
        for package in lock.get(group, []):
            name = package.get("name")
            version = package.get("version")
            if not isinstance(name, str) or not isinstance(version, str):
                continue
            purl = composer_purl(name, version)
            dist = package.get("dist") if isinstance(package.get("dist"), dict) else {}
            source = package.get("source") if isinstance(package.get("source"), dict) else {}
            references = external_references([dist.get("url")], "distribution")
            references += external_references([package.get("homepage")], "website")
            source_references = external_references([source.get("url")], "vcs")
            properties = [{"name": "composer:group", "value": "dev" if is_dev else "prod"}]
            packages.append(
                make_component(
                    name,
                    version,
                    purl,
                    license_entries(package.get("license")),
                    hashes_from_shasum(dist.get("shasum")),
                    references + source_references,
                    properties,
                )
            )

    grouped = {}
    for package in packages:
        grouped.setdefault(package["purl"], []).append(package)
    components = []
    for purl in sorted(grouped):
        merged = grouped[purl][0]
        if any(item.get("properties") == [{"name": "composer:group", "value": "dev"}] for item in grouped[purl]):
            merged["properties"] = [{"name": "composer:group", "value": "dev"}]
        components.append(merged)

    name_to_purl = {package["name"]: package["purl"] for package in components}
    dependencies = {}
    for group, is_dev in (("packages", False), ("packages-dev", True)):
        for package in lock.get(group, []):
            name = package.get("name")
            version = package.get("version")
            if not isinstance(name, str) or not isinstance(version, str):
                continue
            purl = composer_purl(name, version)
            requires = package.get("require") if isinstance(package.get("require"), dict) else {}
            depends_on = sorted(
                {name_to_purl[dep] for dep in requires if dep in name_to_purl and name_to_purl[dep] != purl}
            )
            dependencies[purl] = sorted(set(dependencies.get(purl, []) + depends_on))

    root_name = manifest.get("name") if isinstance(manifest.get("name"), str) else "backend"
    root_version = manifest.get("version") if isinstance(manifest.get("version"), str) else None
    root_purl = composer_purl(root_name, root_version)
    direct = {}
    for group in ("require", "require-dev"):
        values = manifest.get(group) if isinstance(manifest.get(group), dict) else {}
        direct.update(values)
    root_dependencies = sorted(
        {name_to_purl[dep] for dep in direct if dep in name_to_purl}
    )
    dependencies[root_purl] = root_dependencies

    bom = {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "version": 1,
        "metadata": {"component": root_component(root_name, root_version, root_purl)},
        "components": components,
        "dependencies": [
            {"ref": purl, "dependsOn": sorted(deps)}
            for purl, deps in sorted(dependencies.items())
        ],
    }
    return bom, root_purl


def npm_name_from_path(path: str) -> str | None:
    if "node_modules/" not in path:
        return None
    return path.split("node_modules/")[-1].strip("/") or None


def npm_bom() -> tuple[dict, dict]:
    lock = load_json(ROOT / "frontend" / "package-lock.json")
    manifest = load_json(ROOT / "frontend" / "package.json")
    packages = lock.get("packages") if isinstance(lock.get("packages"), dict) else {}
    components = []
    for path, metadata in packages.items():
        if path == "" or not isinstance(metadata, dict):
            continue
        name = metadata.get("name") if isinstance(metadata.get("name"), str) else npm_name_from_path(path)
        version = metadata.get("version") if isinstance(metadata.get("version"), str) else None
        if not name or not version:
            continue
        purl = npm_purl(name, version)
        is_dev = bool(metadata.get("dev"))
        references = external_references([metadata.get("resolved")], "distribution")
        properties = [{"name": "npm:dev", "value": "true" if is_dev else "false"}]
        component = make_component(
            name,
            version,
            purl,
            license_entries(metadata.get("license")),
            hashes_from_integrity(metadata.get("integrity")),
            references,
            properties,
        )
        if is_dev:
            component["scope"] = "optional"
        components.append(component)

    grouped = {}
    for component in components:
        grouped.setdefault(component["purl"], []).append(component)
    deduped = []
    for purl in sorted(grouped):
        merged = grouped[purl][0]
        if any(item.get("scope") == "optional" for item in grouped[purl]):
            merged["scope"] = "optional"
            merged["properties"] = [{"name": "npm:dev", "value": "true"}]
        deduped.append(merged)
    components = deduped

    name_to_purls = {}
    for component in components:
        name_to_purls.setdefault(component["name"], set()).add(component["purl"])
    dependencies = {}
    for path, metadata in packages.items():
        if path == "" or not isinstance(metadata, dict):
            continue
        name = metadata.get("name") if isinstance(metadata.get("name"), str) else npm_name_from_path(path)
        version = metadata.get("version") if isinstance(metadata.get("version"), str) else None
        if not name or not version:
            continue
        purl = npm_purl(name, version)
        declared = metadata.get("dependencies") if isinstance(metadata.get("dependencies"), dict) else {}
        depends_on = set()
        for dep in declared:
            depends_on.update(name_to_purls.get(dep, set()))
        depends_on.discard(purl)
        dependencies[purl] = sorted(set(dependencies.get(purl, []) + sorted(depends_on)))

    root_name = manifest.get("name") if isinstance(manifest.get("name"), str) else "frontend"
    root_version = manifest.get("version") if isinstance(manifest.get("version"), str) else None
    root_purl = npm_purl(root_name, root_version)
    direct = {}
    for group in ("dependencies", "devDependencies", "optionalDependencies"):
        values = manifest.get(group) if isinstance(manifest.get(group), dict) else {}
        direct.update(values)
    root_dependencies = set()
    for dep in direct:
        root_dependencies.update(name_to_purls.get(dep, set()))
    dependencies[root_purl] = sorted(root_dependencies)

    bom = {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "version": 1,
        "metadata": {"component": root_component(root_name, root_version, root_purl)},
        "components": components,
        "dependencies": [
            {"ref": purl, "dependsOn": sorted(deps)}
            for purl, deps in sorted(dependencies.items())
        ],
    }
    return bom, root_purl


def render(bom: dict) -> bytes:
    return (json.dumps(bom, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    boms = {
        "backend": composer_bom()[0],
        "frontend": npm_bom()[0],
    }
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    stale = []
    for name, bom in boms.items():
        path = OUTPUT_DIR / f"{name}.cyclonedx.json"
        content = render(bom)
        if args.check:
            if not path.exists() or path.read_bytes() != content:
                stale.append(str(path.relative_to(ROOT)))
        else:
            path.write_bytes(content)
    if stale:
        for item in stale:
            print(f"stale: {item}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
