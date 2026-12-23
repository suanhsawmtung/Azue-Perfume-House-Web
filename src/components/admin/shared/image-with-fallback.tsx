import { ImageOff } from "lucide-react";
import { useState } from "react";

export const MissingImageFallback = ({
  className = "size-10",
  label = "No image",
}: {
  className?: string;
  label?: string;
}) => {
  return (
    <div
      // className="bg-muted/30 text-muted-foreground border-muted-foreground/40 flex items-center justify-center rounded-md border border-dashed"
      className="flex items-center justify-center"
      aria-label={label}
      role="img"
    >
      <ImageOff className={`${className} size-1/8`} />
    </div>
  );
};

export const ImageWithFallback = ({
  src,
  alt,
  className = "size-10 rounded-md border border-muted object-cover",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return <MissingImageFallback className={className} label={alt} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setHasError(true)}
    />
  );
};
