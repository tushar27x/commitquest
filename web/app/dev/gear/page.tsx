import type { Metadata } from "next";
import { GearReview } from "./gear-review";

export const metadata: Metadata = {
  title: "Gear review · CommitQuest",
  robots: { index: false },
};

/** Review page for the gear renderer (spec 005): 8 classes x the 14 unlock stages. */
export default function GearPage() {
  return <GearReview />;
}
