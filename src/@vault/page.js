import cc from 'classcat';
import { cacheLife } from 'next/cache';
import { connection } from 'next/server';
import ogs from 'open-graph-scraper';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { EmbedError } from './EmbedFallback';
import { Main } from '@ui/box';
import { ServerImage } from '@ui/server';
import { Heading, Link } from '@ui/typography';
import EntryMeta, { dateDateTimeDisplay } from '@ui/components/EntryMeta';
import { Ul, Li } from '@ui/atoms';
import { Talk } from '@ui/components';
import { SlideLayout } from '@ui/talks';
import { compileTalk } from '@vault/talks';

const getOgImageUrl = async url => {
  'use cache';
  cacheLife('days');
  const { result } = await ogs({ url });
  return result.ogImage?.[0]?.url ?? null;
};

const Embed = async ({ url }) => {
  // ogs bypasses Next's fetch tracking, so opt out of prerendering explicitly.
  await connection();
  const imageUrl = await getOgImageUrl(url);

  if (!imageUrl) return null;

  return (
    <div>
      <ServerImage src={imageUrl} />
    </div>
  );
};

/**
 * @type {import('react').FC<{
 *  link: NonNullable<import('./server').PageFMSchema['link']>;
 * }>}
 */
const LinkHeader = ({ link }) => {
  const { date, dateTime } = dateDateTimeDisplay(link.bookmarked_at);

  return (
    <div className="mb-4">
      <header className="mb-4">
        <Heading level={2} variant="article" className="text-center">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            {link.title}
          </a>
        </Heading>
        <EntryMeta date={date} dateTime={dateTime} />
      </header>
      <ErrorBoundary FallbackComponent={EmbedError}>
        <Suspense
          fallback={
            <div className="font-ovo text-xl font-bold">Loading...</div>
          }
        >
          <Embed url={link.url} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};

const LinkFooter = async ({ link }) => {
  return (
    <div>
      <Heading level={2} variant="h-2">
        Related
      </Heading>
      <Ul>
        {link.related.map(related => (
          <Li key={related.web.slug}>
            <Link href={'/' + related.web.slug}>{related.web.title}</Link>
          </Li>
        ))}
      </Ul>
    </div>
  );
};

const EssayHeader = ({ featuredMedia, frontmatter, date, dateTime }) => {
  return (
    <header className="mb-8">
      <div className={cc(['w-full', 'bg-etched', 'rounded', 'p-5', 'mb-4'])}>
        {featuredMedia && (
          <div className="relative overflow-hidden rounded w-full h-80">
            <ServerImage
              src={featuredMedia.source}
              altText={featuredMedia.alt}
              className="absolute pin-y-50 pin-x-50 translate-x-[-50%] translate-y-[-50%]"
              priority
            />
          </div>
        )}
        <Heading level={1} variant="article" className="text-center">
          {frontmatter.web.title}
        </Heading>
        <div className="flex justify-center">
          <EntryMeta
            date={date}
            dateTime={dateTime}
            author="James DiGioia"
            className="grow-0"
          />
        </div>
      </div>
    </header>
  );
};

const GalleryFooter = ({ gallery }) => {
  return (
    <div className="grid grid-cols-3 grid-rows-auto gap-4">
      {gallery.images.map((image, i) => (
        <ServerImage key={i} src={image.source} altText={image.alt} />
      ))}
    </div>
  );
};

/**
 * @type {import('react').FC<{ source: string }>}
 */
const TalkServer = async ({ source }) => {
  const slides = await compileTalk(source);
  return (
    <main className="h-screen w-screen bg-black">
      <Talk
        slides={slides.map((slide, i) => (
          <SlideLayout key={i}>{slide.content}</SlideLayout>
        ))}
      />
    </main>
  );
};

/**
 * @type {import('react').FC<{
 *  content: import('react').ReactNode;
 *  frontmatter: import('./server').PageFMSchema;
 *  source: string;
 * }>}
 */
export const VaultPage = async ({ content, frontmatter, source }) => {
  return (
    <>
      {frontmatter.talk ? (
        <Suspense>
          <TalkServer source={source} />
        </Suspense>
      ) : (
        <Main wide={frontmatter.web.slug === 'resume'}>
          {frontmatter.essay ? (
            <EssayHeader
              featuredMedia={frontmatter.essay?.featuredMedia}
              frontmatter={frontmatter}
              {...dateDateTimeDisplay(frontmatter.web.published_at)}
            />
          ) : null}
          {frontmatter.link ? <LinkHeader link={frontmatter.link} /> : null}
          {content}
          {frontmatter.gallery ? (
            <GalleryFooter gallery={frontmatter.gallery} />
          ) : null}
          {frontmatter.link ? <LinkFooter link={frontmatter.link} /> : null}
        </Main>
      )}
    </>
  );
};
