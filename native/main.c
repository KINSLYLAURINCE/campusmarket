#include "list_parser.h"

#include <stdio.h>

int main(void)
{
    char input[LIST_MAX_INPUT_LEN + 1u];
    size_t len = 0u;
    int too_long = 0;
    int c = EOF;
    TokenList list;

    while ((c = getchar()) != EOF && c != '\n') {
        if (len < LIST_MAX_INPUT_LEN) {
            input[len++] = (char)c;
        } else {
            too_long = 1;
        }
    }

    if (too_long || ferror(stdin)) {
        puts("REJECT");
        return 0;
    }

    input[len] = '\0';

    if (list_parse(input, len, &list) == LIST_STATUS_OK) {
        puts("OK");
    } else {
        puts("REJECT");
    }

    return 0;
}
