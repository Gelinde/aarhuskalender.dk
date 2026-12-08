import type { Metadata } from "next";
import { fillCount } from "@/lib/public/category-copy";
import { cheapestPrice } from "@/lib/public/format";
import type { PublicActivityDetail } from "@/lib/public/queries";
import { absoluteUrl, mediaUrl, siteUrl } from "@/lib/public/site";

function fillActivitySeo(value: string, activity: PublicActivityDetail) {
  return fillCount(value, activity.places.length).replace(
    /\[CHEAPEST\]/gi,
    cheapestPrice(activity),
  );
}

export function activityMetadata(activity: PublicActivityDetail): Metadata {
  const title = fillActivitySeo(activity.seo_title ?? activity.name, activity);
  const description = fillActivitySeo(activity.seo_description ?? activity.excerpt, activity);
  const url = absoluteUrl(`/${activity.slug}`);
  const image = mediaUrl(activity.cover_image_url);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "da_DK",
      siteName: "Aarhus Kalender",
      title,
      description,
      url,
      publishedTime: activity.published_at ?? undefined,
      images: [{ url: image, alt: activity.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export function siteMetadataBase() {
  return new URL(siteUrl());
}
