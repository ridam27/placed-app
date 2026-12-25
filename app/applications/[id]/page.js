import ApplicationDetailsClient from "@/components/ApplicationDetailsClient";

export default async function ApplicationDetailsPage({ params }) {
  const { id } = await params;
  return <ApplicationDetailsClient id={id} />;
}
