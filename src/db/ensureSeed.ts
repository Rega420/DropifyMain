import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  announcements,
  inviteCodes,
  personalNotices,
  siteSettings,
  storeProducts,
  storeSettings,
  vipProducts,
  vipTiers,
} from './schema.ts';
import {
  SEED_ANNOUNCEMENTS,
  SEED_INVITES,
  SEED_NOTICES,
  SEED_SITE_SETTINGS,
  SEED_STORE_SETTINGS,
  SEED_VIP_PRODUCTS,
  SEED_VIP_TIERS,
  buildSeedStoreProducts,
} from './seedData.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  await db
    .insert(siteSettings)
    .values(SEED_SITE_SETTINGS)
    .onConflictDoNothing({ target: siteSettings.id });

  await db
    .insert(storeSettings)
    .values(SEED_STORE_SETTINGS)
    .onConflictDoNothing({ target: storeSettings.id });

  for (const tier of SEED_VIP_TIERS) {
    await db
      .insert(vipTiers)
      .values(tier)
      .onConflictDoNothing({ target: vipTiers.id });
  }

  for (const product of SEED_VIP_PRODUCTS) {
    await db
      .insert(vipProducts)
      .values(product)
      .onConflictDoNothing({ target: vipProducts.id });
  }

  for (const invite of SEED_INVITES) {
    await db
      .insert(inviteCodes)
      .values(invite)
      .onConflictDoNothing({ target: inviteCodes.code });
  }

  for (const ann of SEED_ANNOUNCEMENTS) {
    await db
      .insert(announcements)
      .values(ann)
      .onConflictDoNothing({ target: announcements.id });
  }

  for (const notice of SEED_NOTICES) {
    await db
      .insert(personalNotices)
      .values({ ...notice, readByEmails: [] })
      .onConflictDoNothing({ target: personalNotices.id });
  }

  const [{ value: existingStoreCount }] = await db
    .select({ value: count() })
    .from(storeProducts);

  if (Number(existingStoreCount) === 0) {
    const allProducts = buildSeedStoreProducts();
    const chunkSize = 100;
    for (let i = 0; i < allProducts.length; i += chunkSize) {
      const chunk = allProducts.slice(i, i + chunkSize);
      await db
        .insert(storeProducts)
        .values(chunk)
        .onConflictDoNothing({ target: storeProducts.id });
    }
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
