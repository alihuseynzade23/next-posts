const POSITIVE_INTEGER_PATTERN = "[1-9]\\d*";

export const routes = {
  home: "/",
  post: (postId: number) => `/post-${postId}`,
  postComments: (postId: number) => `/post-${postId}-comments`,
} as const;

export const publicRouteRewrites = [
  {
    source: `/post-:id(${POSITIVE_INTEGER_PATTERN})`,
    destination: "/posts/:id",
  },
  {
    source: `/post-:id(${POSITIVE_INTEGER_PATTERN})-comments`,
    destination: "/posts/:id/comments",
  },
];

export const internalRouteRedirects = [
  {
    source: `/posts/:id(${POSITIVE_INTEGER_PATTERN})`,
    destination: "/post-:id",
    permanent: true,
  },
  {
    source: `/posts/:id(${POSITIVE_INTEGER_PATTERN})/comments`,
    destination: "/post-:id-comments",
    permanent: true,
  },
];

const POSITIVE_INTEGER = new RegExp(`^${POSITIVE_INTEGER_PATTERN}$`);

export function parsePositiveInteger(value: string | null | undefined): number | null {
  if (!value || !POSITIVE_INTEGER.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
