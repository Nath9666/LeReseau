import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { computeFamilies } from "./families";
import { indexNetwork } from "./lineage";
import { getNetwork, getSchool } from "./network";

/** Tout ce qu'une page d'école doit savoir, calculé une seule fois par requête. */
export const getSchoolContext = cache(async (slug: string) => {
  const school = await getSchool(slug);
  if (!school) notFound();
  const network = await getNetwork(school.id);
  return {
    school,
    network,
    families: computeFamilies(network),
    index: indexNetwork(network),
  };
});
