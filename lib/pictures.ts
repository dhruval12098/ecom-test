import { getImageProps } from "next/image";

const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`;

/**
 * The same picture, made as small as its place on the screen allows. "sizes" is how wide it is shown.
 * Only for pictures from our own storage: null for all others.
 */
export const fitPicture = (src: string | null | undefined, sizes: string) => {
  if (!src?.startsWith(STORAGE) || /\.(svg|gif)$/i.test(src)) return null;
  const { props } = getImageProps({ src, alt: "", width: 640, height: 640, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes };
};
