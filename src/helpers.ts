type RedditClient = {
  getCommentById(id: string): Promise<{ postId: string }>;
  getPostById(id: string): Promise<{
    id: string;
    title?: string;
    authorName?: string;
    subredditName?: string;
    permalink?: string;
  }>;
  getCurrentUser(): Promise<{ username?: string } | undefined>;
};

type MenuContext = {
  postId?: string;
  commentId?: string;
  reddit: RedditClient;
};

export async function resolveTargetPost(
  context: MenuContext
): Promise<{ postId: string; title: string; permalink?: string } | null> {
  let targetPostId = context.postId;
  if (!targetPostId && context.commentId) {
    const comment = await context.reddit.getCommentById(context.commentId);
    targetPostId = comment.postId;
  }
  if (!targetPostId) return null;

  const post = await context.reddit.getPostById(targetPostId);
  return {
    postId: targetPostId,
    title: post.title ?? '[untitled post]',
    permalink: post.permalink,
  };
}

export async function getModUsername(reddit: RedditClient): Promise<string> {
  const user = await reddit.getCurrentUser();
  return user?.username ?? 'unknown';
}
