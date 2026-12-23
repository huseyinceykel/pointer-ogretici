export interface Example {
  id: string;
  title: string;
  code: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "adres",
    title: "Değişken ve adres",
    code: `#include <stdio.h>

int main() {
    int x = 5;
    int *p = &x;
    *p = 10;
    printf("%d\\n", x);
    return 0;
}`,
  },
  {
    id: "swap",
    title: "swap neden çalışmıyor?",
    code: `#include <stdio.h>

void swap(int a, int b) {
    int t = a;
    a = b;
    b = t;
}

int main() {
    int x = 1, y = 2;
    swap(x, y);
    printf("%d %d\\n", x, y);
    return 0;
}`,
  },
  {
    id: "swap-ptr",
    title: "swap (adresle)",
    code: `#include <stdio.h>

void swap(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main() {
    int x = 1, y = 2;
    swap(&x, &y);
    printf("%d %d\\n", x, y);
    return 0;
}`,
  },
  {
    id: "dizi",
    title: "Dizi ve pointer aritmetiği",
    code: `#include <stdio.h>

int main() {
    int a[4] = {10, 20, 30, 40};
    int *p = a;
    p = p + 2;
    printf("%d %d\\n", *p, a[3]);
    return 0;
}`,
  },
  {
    id: "malloc",
    title: "malloc ve free",
    code: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int *p = (int *)malloc(3 * sizeof(int));
    p[0] = 7;
    p[1] = 8;
    p[2] = 9;
    printf("%d\\n", p[1]);
    free(p);
    return 0;
}`,
  },
  {
    id: "dangling",
    title: "Hata: free sonrası erişim",
    code: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int *p = (int *)malloc(sizeof(int));
    *p = 5;
    free(p);
    printf("%d\\n", *p);
    return 0;
}`,
  },
  {
    id: "liste",
    title: "Bağlı liste",
    code: `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int val;
    struct Node *next;
};

int main() {
    struct Node *head = NULL;
    for (int i = 1; i <= 3; i++) {
        struct Node *n = (struct Node *)malloc(sizeof(struct Node));
        n->val = i;
        n->next = head;
        head = n;
    }
    printf("%d\\n", head->val);
    return 0;
}`,
  },
];
