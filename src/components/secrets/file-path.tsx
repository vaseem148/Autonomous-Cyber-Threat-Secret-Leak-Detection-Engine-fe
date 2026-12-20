import { Fragment } from 'react';

/** A path that may break after every slash, and not only in the middle of a word. */
export function FilePath({ path }: { path: string }) {
  return path.split('/').map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? (
        <>
          /<wbr />
        </>
      ) : null}
      {part}
    </Fragment>
  ));
}
