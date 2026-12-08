import Image, { type ImageProps } from "next/image";
import { shouldOptimizeImage } from "@/lib/public/images";

export default function RemoteImage(props: ImageProps) {
  return <Image {...props} unoptimized={props.unoptimized ?? !shouldOptimizeImage(props.src)} />;
}
