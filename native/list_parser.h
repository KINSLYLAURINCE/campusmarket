#ifndef LIST_PARSER_H
#define LIST_PARSER_H

#include <stddef.h>

#define LIST_MAX_INPUT_LEN 128u
#define LIST_MAX_TOKENS 8u
#define LIST_MAX_TOKEN_LEN 16u
#define LIST_ALLOWED_COUNT 4u

typedef enum {
    LIST_STATUS_OK = 0,
    LIST_STATUS_INVALID = 1,
    LIST_STATUS_TOO_LONG = 2,
    LIST_STATUS_TOO_MANY_TOKENS = 3,
    LIST_STATUS_DISALLOWED_TOKEN = 4
} ListStatus;

typedef struct {
    char tokens[LIST_MAX_TOKENS][LIST_MAX_TOKEN_LEN + 1u];
    size_t count;
} TokenList;

ListStatus list_parse(const char *input, size_t input_len, TokenList *out);

#endif
