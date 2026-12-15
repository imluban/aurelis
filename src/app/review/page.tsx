import type { Metadata } from "next";
import ReviewExperience from "@/components/reviews/review-experience";

export const metadata: Metadata = {
  title: "Share Your Experience",
  description:
    "Share your experience with your AURELIS purchases. Verified customer reviews help others discover products with confidence.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReviewPage() {
  return <ReviewExperience />;
}
