import * as React from 'react';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createStaticClient } from '@/lib/supabase/server';
import { generateSlug } from '@/src/utils/slugUtils';
import ProductPageClient from '@/src/page-components/ProductPage';

interface Props {
  params: Promise<{ categorySlug: string; productSlug: string }>;
}

const getActiveProducts = cache(async () => {
  const supabase = createStaticClient();
  const { data: products } = await supabase
    .from('products')
    .select('id, title, description, price, original_price, discount_percentage, images, main_image, tags, categories, gender, product_type, poster_size, poster_pricing, video_url, item_details, delivery_info, did_you_know')
    .eq('status', 'active');
  return products || [];
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categorySlug, productSlug } = await params;
  const products = await getActiveProducts();
  const product = products.find((p) => generateSlug(p.title) === productSlug);

  if (!product) {
    return {
      title: 'Premium Art Print & Luxury Wall Decor | Lurevi',
      alternates: {
        canonical: `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
        languages: {
          'en-IN': `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
          'x-default': `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
        },
      },
    };
  }

  const image = Array.isArray(product.images) ? product.images[0] : product.images;
  const imageUrl = image || 'https://lurevi.in/logo.png';
  const shortDescription = product.description
    ? product.description.replace(/<[^>]*>/g, '').substring(0, 160)
    : '';

  const descText = `Buy ${product.title} as a premium digital art print. ${shortDescription ? shortDescription + ' ' : ''}Free shipping above ₹999. Ships across India.`;

  // Determine if this is a painting category to customize the title text
  const isPainting = categorySlug.toLowerCase() === 'painting';
  const titleText = `${product.title} — Digital ${isPainting ? 'Painting' : 'Art'} Print | Lurevi`;

  return {
    title: titleText,
    description: descText,
    alternates: {
      canonical: `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
      languages: {
        'en-IN': `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
        'x-default': `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
      },
    },
    openGraph: {
      type: 'website',
      title: `${product.title} | Lurevi`,
      description: shortDescription || descText,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: product.title }],
      url: `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.title} | Lurevi`,
      description: shortDescription || descText,
      images: [imageUrl],
    },
    other: {
      'product:price:amount': String(product.price ?? ''),
      'product:price:currency': 'INR',
    },
  };
}

export async function generateStaticParams() {
  const products = await getActiveProducts();

  const params: Array<{ categorySlug: string; productSlug: string }> = [];

  for (const product of products || []) {
    if (!product.title || !Array.isArray(product.categories) || product.categories.length === 0) {
      continue;
    }
    const isClothing =
      product.gender === 'Men' || product.gender === 'Women' || product.gender === 'Unisex' ||
      product.categories.some((c: string) => /men|women|unisex|clothing|hoodie|sweatshirt|t-shirt|tshirt/i.test(c));
    if (isClothing) continue;

    const categorySlug = generateSlug(product.categories[0]);
    const productSlug = generateSlug(product.title);
    params.push({
      categorySlug,
      productSlug,
    });
  }

  return params;
}

export const revalidate = 3600;

export default async function ProductPage({ params }: Props) {
  const { categorySlug, productSlug } = await params;
  const products = await getActiveProducts();

  const product = products.find((p) => generateSlug(p.title) === productSlug);

  if (!product) {
    return notFound();
  }

  const images = product && (Array.isArray(product.images) ? product.images : product.images ? [product.images] : []);
  const fallbackImages = images && images.length > 0 ? images : ['https://lurevi.in/logo.png'];

  return (
    <>
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Product',
                  '@id': `https://lurevi.in/categories/${categorySlug}/${productSlug}/#product`,
                  name: product.title,
                  description: product.description?.replace(/<[^>]*>/g, '') ?? undefined,
                  image: fallbackImages,
                  brand: { '@type': 'Brand', name: 'Lurevi' },
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: '4.8',
                    reviewCount: '15'
                  },
                  offers: {
                    '@type': 'Offer',
                    url: `https://lurevi.in/categories/${categorySlug}/${productSlug}`,
                    priceCurrency: 'INR',
                    price: product.price,
                    availability: 'https://schema.org/InStock',
                    seller: { '@id': 'https://lurevi.in/#organization' },
                    hasMerchantReturnPolicy: {
                      '@type': 'MerchantReturnPolicy',
                      applicableCountry: 'IN',
                      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                      merchantReturnDays: 7,
                      returnMethod: 'https://schema.org/ReturnByMail',
                      returnFees: 'https://schema.org/FreeReturn',
                    },
                    shippingDetails: {
                      '@type': 'OfferShippingDetails',
                      shippingRate: {
                        '@type': 'MonetaryAmount',
                        value: 0,
                        currency: 'INR',
                      },
                      shippingDestination: {
                        '@type': 'DefinedRegion',
                        addressCountry: 'IN',
                      },
                      deliveryTime: {
                        '@type': 'ShippingDeliveryTime',
                        handlingTime: {
                          '@type': 'QuantitativeValue',
                          minValue: 1,
                          maxValue: 2,
                          unitCode: 'DAY',
                        },
                        transitTime: {
                          '@type': 'QuantitativeValue',
                          minValue: 3,
                          maxValue: 5,
                          unitCode: 'DAY',
                        },
                      },
                    },
                  },
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lurevi.in' },
                    { '@type': 'ListItem', position: 2, name: 'Categories', item: 'https://lurevi.in/categories' },
                    {
                      '@type': 'ListItem',
                      position: 3,
                      name: categorySlug.replace(/-/g, ' '),
                      item: `https://lurevi.in/categories/${categorySlug}`,
                    },
                    { '@type': 'ListItem', position: 4, name: product.title, item: `https://lurevi.in/categories/${categorySlug}/${productSlug}` },
                  ],
                },
              ],
            }),
          }}
        />
      )}

      {/* Full interactive React page */}
      <ProductPageClient initialProduct={product} />
    </>
  );
}
