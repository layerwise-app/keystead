import { createFileRoute, notFound } from '@tanstack/react-router';
import { Editor } from '~/features/dashboard/editor';
import { demoEditor } from '~/lib/demo.functions';

export const Route = createFileRoute('/demo/homes/$id')({
  loader: async ({ params }) => {
    const data = await demoEditor({ data: params.id });
    if (!data) throw notFound();
    return data;
  },
  component: function EditorPage() {
    const data = Route.useLoaderData();
    return <Editor key={data.id} data={data} />;
  }
});
