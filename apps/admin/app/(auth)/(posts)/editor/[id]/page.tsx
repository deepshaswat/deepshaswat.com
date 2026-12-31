import EditPostComponent from "../../../_components/crud-posts/edit-post-component";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  return <EditPostComponent params={await params} />;
}
