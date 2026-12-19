import type { WinterSchoolDbLike } from "./winter-school-confirmation";

export const WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY =
  "winter-school-registration";
export const WINTER_SCHOOL_SETTINGS_COLLECTION = "settings";

export async function getWinterSchoolRegistrationIsOpen(
  db: WinterSchoolDbLike,
): Promise<boolean> {
  const settings = await db
    .collection(WINTER_SCHOOL_SETTINGS_COLLECTION)
    .findOne(
      { _key: WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY },
      { projection: { isOpen: 1 } },
    );

  return Boolean(settings && "isOpen" in settings && settings.isOpen === true);
}

export async function setWinterSchoolRegistrationIsOpen(
  db: WinterSchoolDbLike,
  isOpen: boolean,
): Promise<void> {
  await db.collection(WINTER_SCHOOL_SETTINGS_COLLECTION).updateOne(
    { _key: WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY },
    {
      $set: {
        _key: WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY,
        isOpen,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );
}
