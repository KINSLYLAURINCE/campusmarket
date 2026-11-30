CC ?= cc
FUZZ_CC ?= clang
WARNINGS := -Wall -Wextra -Werror
CFLAGS ?= -std=c11 -O2 -pedantic
SANFLAGS := -fsanitize=address,undefined -fno-omit-frame-pointer
FUZZ_SANFLAGS := -fsanitize=fuzzer,address,undefined -fno-omit-frame-pointer

.PHONY: all test asan fuzz clean

all: list_cli

list_cli: main.c list_parser.c list_parser.h
	$(CC) $(WARNINGS) $(CFLAGS) -o $@ main.c list_parser.c

list_cli_asan: main.c list_parser.c list_parser.h
	$(CC) $(WARNINGS) $(CFLAGS) $(SANFLAGS) -o $@ main.c list_parser.c

fuzz: fuzz.c list_parser.c list_parser.h
	$(FUZZ_CC) $(WARNINGS) $(CFLAGS) $(FUZZ_SANFLAGS) -o $@ fuzz.c list_parser.c

TEST_VECTORS = set -e; \
	check() { \
		expected=$$1; \
		input=$$2; \
		actual=$$(printf '%s\n' "$$input" | "$$CLI"); \
		if [ "$$actual" != "$$expected" ]; then \
			printf 'FAIL input=%s expected=%s actual=%s\n' "$$input" "$$expected" "$$actual"; \
			exit 1; \
		fi; \
	}; \
	check OK alpha; \
	check OK beta,gamma; \
	check OK alpha,beta,gamma,delta; \
	check REJECT ''; \
	check REJECT alpha,; \
	check REJECT ,alpha; \
	check REJECT alpha,,beta; \
	check REJECT ALPHA; \
	check REJECT 'alpha beta'; \
	check REJECT epsilon; \
	check REJECT alpha-1; \
	check REJECT alpha,beta,gamma,delta,alpha,beta,gamma,delta,alpha; \
	token=; i=0; while [ $$i -lt 17 ]; do token=$${token}a; i=$$((i + 1)); done; \
	check REJECT "$$token"; \
	line=; i=0; while [ $$i -lt 129 ]; do line=$${line}a; i=$$((i + 1)); done; \
	check REJECT "$$line"; \
	printf 'all tests passed\n'

test: list_cli
	@CLI=./list_cli; $(TEST_VECTORS)

asan: list_cli_asan
	@CLI=./list_cli_asan; $(TEST_VECTORS)

clean:
	rm -f list_cli list_cli_asan fuzz
