import { HoverPreviewLink } from '@/lab/hover-preview-link';
import { openProject } from '@/lib/site-events';

interface Props {
  slug: string;
  title: string;
  caption: string;
  image: string;
}

export default function ProjectPreviewLink({ slug, title, caption, image }: Props) {
  return (
    <HoverPreviewLink
      href="#projects"
      onClick={(event) => {
        event.preventDefault();
        openProject(slug);
      }}
      title={title}
      domain={caption}
      image={<img src={image} alt={title} className="size-full object-cover" />}
      className="text-sm"
    >
      See how it was built
    </HoverPreviewLink>
  );
}
