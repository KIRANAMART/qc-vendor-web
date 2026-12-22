// An approved vendor for the locations test (KAN-325), made on the backend with the same class that
// staff use to approve (CreateVendorFromApplication), without the KYC files: that way is tested by the admin web
// (KAN-322) and by vendor-registration.spec.ts. Its city is live only while a test runs, because customers
// get vendor locations only in a live city.
import { createTestOwner, newTestMobile, runTinker, type TestOwner } from './dev-env';
import { newTestShop } from './test-shop';

/** Kavaratti, an island about 400 km from the mainland: real addresses, but none of our customers. */
export const CITY = {
  name: 'Test City Locations',
  code: 'ZZL',
  latitude: 10.5669,
  longitude: 72.6417
};

export interface ApprovedVendor {
  shop: ReturnType<typeof newTestShop>;
  owner: TestOwner;
}

const MODELS = 'App\\Modules\\Partners\\Domain\\Models';
/** A PHP array of plain texts and numbers. */
const phpArray = (values: Record<string, string | number>) =>
  `[${Object.entries(values)
    .map(([key, value]) => `"${key}" => ${JSON.stringify(value)}`)
    .join(', ')}]`;

/** Makes the city if it is missing. Live = customers there can order from vendors. */
export function setCityLive(live: boolean): void {
  const { code, ...values } = CITY;
  const status = live ? 'live' : 'coming_soon';
  runTinker(
    `App\\Modules\\Stores\\Domain\\Models\\City::query()->updateOrCreate(["code" => "${code}"], ` +
      `${phpArray({ ...values, state: 'Lakshadweep', status })});`
  );
}

export async function createApprovedVendor(): Promise<ApprovedVendor> {
  const shop = newTestShop();
  const application = phpArray({
    status: 'approved',
    submit_count: 1,
    shop_name: shop.shopName,
    legal_name: shop.legalName,
    business_type: 'proprietorship',
    building_street: 'Test jetty 2',
    area: 'Kavaratti',
    pincode: '682555',
    delivery_mode: 'own_delivery',
    owner_name: shop.owner,
    owner_email: `${shop.pan.toLowerCase()}@example.test`,
    owner_phone: `+91${newTestMobile()}`,
    gstin: shop.gstin,
    pan: shop.pan,
    fssai_number: shop.fssai,
    fssai_valid_until: `${new Date().getFullYear() + 2}-03-31`,
    bank_account_name: shop.legalName,
    bank_account_number: shop.account,
    bank_ifsc: shop.ifsc
  });
  const output = runTinker(
    [
      `$city = App\\Modules\\Stores\\Domain\\Models\\City::query()->where("code", "${CITY.code}")->sole();`,
      `$application = (new ${MODELS}\\VendorApplication)->forceFill(${application});`,
      `$application->forceFill(["city_id" => $city->id, "sells" => [${MODELS.replace('Models', 'Enums')}\\ProductGroup::Grocery],`,
      `"number" => DB::scalar("select nextval(?)", ["partners.vendor_application_number"]), "submitted_at" => now()])->save();`,
      `$approval = new ${MODELS}\\VendorApplicationEvent(["by_name" => "E2E test", "happened_at" => now()]);`,
      `$vendor = app(App\\Modules\\Partners\\Application\\Vendors\\CreateVendorFromApplication::class)($application, $approval);`,
      `echo "vendor=", $vendor->id;`
    ].join(' ')
  );
  const id = /vendor=(\w{26})/.exec(output)?.[1];
  if (!id) throw new Error(`The test vendor was not made: ${output}`);
  return { shop, owner: await createTestOwner('locations', shop.owner, id) };
}
