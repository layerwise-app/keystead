import { createFileRoute, notFound } from '@tanstack/react-router';
import { useEffect } from 'react';
import { config } from '~/config';
import { HomeView } from '~/components/homes/home-view';
import { Page } from '~/components/site/page';
import { formatBeds, formatPrice, isClosed, TYPE_LABEL } from '~/lib/format';
import { lastHome } from '~/lib/last-home';
import { largest, pictureUrl } from '~/lib/pictures';
import { siteUrl } from '~/lib/site';
import { loadHome, recordView } from '~/lib/site.functions';
import type { PublicHome } from '~/lib/types';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/homes/$slug')({
  loader: async ({ params }) => {
    const data = await loadHome({ data: params.slug });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const home = loaderData?.home;
    if (!home) return seo({ title: 'Not found', noindex: true });
    const cover = home.pictures[0];
    return seo({
      title: `${home.title}, ${home.neighborhood?.name ?? config.city} | ${config.brand.name}`,
      description: home.summary || home.description.slice(0, 155),
      path: `/homes/${home.slug}`,
      image:
        home.shareImage ??
        (cover ? pictureUrl(cover, largest(cover)) : undefined),
      imageAlt: `${home.title}, ${formatPrice(home.price, home.deal)}`,
      // Sold and let homes stay readable, but aren't offered to search.
      noindex: isClosed(home.status),
      jsonLd: listingData(home)
    });
  },
  component: HomePage
});

const SCHEMA_TYPE = {
  studio: 'Apartment',
  apartment: 'Apartment',
  loft: 'Apartment',
  townhouse: 'House',
  house: 'SingleFamilyResidence',
  cottage: 'SingleFamilyResidence',
  farmhouse: 'SingleFamilyResidence'
};

/** Built only from what the page itself was given, so it can't say more. */
function listingData(home: PublicHome) {
  const { office } = config.agent;
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: home.title,
    description: home.summary,
    url: siteUrl(`/homes/${home.slug}`),
    ...(home.publishedAt
      ? { datePosted: new Date(home.publishedAt).toISOString().slice(0, 10) }
      : {}),
    image: home.pictures
      .slice(0, 6)
      .map((p) => siteUrl(pictureUrl(p, largest(p)))),
    mainEntity: {
      '@type': SCHEMA_TYPE[home.type],
      name: `${TYPE_LABEL[home.type]}, ${formatBeds(home.bedrooms).toLowerCase()}`,
      numberOfBedrooms: home.bedrooms,
      numberOfBathroomsTotal: home.bathrooms,
      floorSize: {
        '@type': 'QuantitativeValue',
        value: Math.round(home.area),
        unitCode: 'MTK'
      },
      ...(home.yearBuilt ? { yearBuilt: home.yearBuilt } : {}),
      address: {
        '@type': 'PostalAddress',
        streetAddress: home.address,
        addressLocality: config.city,
        addressCountry: office.country
      }
    },
    offers: {
      '@type': 'Offer',
      price: home.price,
      priceCurrency: config.currency,
      businessFunction:
        home.deal === 'rent'
          ? 'http://purl.org/goodrelations/v1#LeaseOut'
          : 'http://purl.org/goodrelations/v1#Sell',
      availability: isClosed(home.status)
        ? 'https://schema.org/SoldOut'
        : home.status === 'under_offer'
          ? 'https://schema.org/LimitedAvailability'
          : 'https://schema.org/InStock',
      seller: {
        '@type': 'RealEstateAgent',
        name: config.agent.name,
        url: siteUrl('/')
      }
    }
  };
}

function HomePage() {
  const data = Route.useLoaderData();
  const { slug } = data.home;
  useEffect(() => {
    // From here on, going back returns the picture to this home's card.
    if (lastHome.get() !== slug) lastHome.set(slug, false);
    void recordView({ data: slug }).catch(() => {});
  }, [slug]);
  return (
    <Page>
      <HomeView key={slug} {...data} />
    </Page>
  );
}
