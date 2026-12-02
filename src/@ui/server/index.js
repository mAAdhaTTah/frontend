import 'server-only';
import Image from 'next/image';
import { Suspense } from 'react';
import { TweetSkeleton, EmbeddedTweet, TweetNotFound } from 'react-tweet';
import { getTweet as _getTweet } from 'react-tweet/api';
import { getPlaiceholder } from 'plaiceholder';
import { cacheLife, cacheTag } from 'next/cache';
import { Post } from '@ui/components';
import { Heading } from '@ui/typography';
import { getRecentEssayExcerpts } from '@vault/server';

const getTweet = async id => {
  'use cache';
  cacheTag('tweet');
  cacheLife({ revalidate: 3600 * 24 });
  return _getTweet(id);
};

const TweetPage = async ({ id }) => {
  try {
    const tweet = await getTweet(id);
    // eslint-disable-next-line react-hooks/error-boundaries
    return tweet ? <EmbeddedTweet tweet={tweet} /> : <TweetNotFound />;
  } catch (error) {
    console.error(error);
    return <TweetNotFound error={error} />;
  }
};

export const getImageInfo = async src => {
  'use cache';
  cacheLife('max');

  if (src.startsWith('/vault/_meta/attachments/')) {
    const filename = src.replace('/vault/_meta/attachments/', '');
    const { default: res } = await import(
      '../../../vault/_meta/attachments/' + filename
    );

    return {
      src: res.src,
      base64: res.blurDataURL,
      height: res.height,
      width: res.width,
    };
  } else {
    const res = await fetch(src, {
      cache: 'no-store',
    });
    // Check before decoding: an error body (e.g. a 429 from GitHub's
    // og:image service) otherwise reaches sharp as an opaque "unsupported
    // image format". Throwing also keeps the failure out of the cache.
    // Content-Type isn't checked because static.jamesdigioia.com serves
    // images as application/octet-stream.
    if (!res.ok) {
      throw new Error(`Failed to fetch image ${src}: ${res.status}`);
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    const {
      base64,
      metadata: { width, height },
    } = await getPlaiceholder(buffer);
    return { src, base64, width, height };
  }
};

const TWITTER_ID_REGEX = /https:\/\/twitter.com\/(.*)\/(.*)\/(?<twId>[0-9]+)/;

export const ServerEmbed = async ({ src, ...props }) => {
  if (src.startsWith('https://twitter.com')) {
    const twId = TWITTER_ID_REGEX.exec(src)?.groups?.twId;
    if (!twId) return <TweetNotFound />;
    return (
      // TODO Put tweet outside of `p`
      <Suspense fallback={<TweetSkeleton />}>
        <TweetPage id={twId} />
      </Suspense>
    );
  }

  return <ServerImage src={src} {...props} />;
};

export const ServerImage = async ({
  src,
  altText,
  className = '',
  priority = false,
}) => {
  const { width, height, base64, src: srcNew } = await getImageInfo(src);

  return (
    <Image
      width={width}
      height={height}
      alt={altText ?? ''}
      src={srcNew}
      blurDataURL={base64}
      placeholder={base64 ? 'blur' : 'empty'}
      className={className}
      priority={priority}
    />
  );
};

export const RecentEssays = async () => {
  const excerpts = await getRecentEssayExcerpts();

  return (
    <>
      <Heading level={2} variant="h-2">
        Recent Essays
      </Heading>
      {excerpts.map(excerpt => (
        <div className="-m-5">
          <Post.Excerpt key={excerpt.id} {...excerpt} />
        </div>
      ))}
    </>
  );
};
