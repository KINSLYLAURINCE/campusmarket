#include "list_parser.h"

#include <stddef.h>
#include <stdint.h>

int LLVMFuzzerTestOneInput(const uint8_t *data, size_t size)
{
    TokenList list;

    (void)list_parse((const char *)data, size, &list);
    return 0;
}
