import { createFileRoute, notFound } from '@tanstack/react-router';
import { Editor } from '~/features/dashboard/editor';
import { fetchEditor } from '~/lib/owner.functions';

export const Route = createFileRoute('/dashboard/homes/$id')({
  loader: async ({ params }) => {
    const result = await fetchEditor({ data: params.id });
    if (!result.ok) throw notFound();
    return result.value;
  },
  component: function EditorPage() {
    const data = Route.useLoaderData();
    return <Editor key={data.id} data={data} />;
  }
});
