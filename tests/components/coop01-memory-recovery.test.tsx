// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DiscussionMemoryForm } from '../../src/components/DiscussionMemoryForm';

const record = '11111111-1111-4111-8111-111111111111';
function renderForm(fetcher: typeof fetch) {
  vi.stubGlobal('fetch', fetcher);
  render(<DiscussionMemoryForm projectId={record} groupId={record} entryId={record} subjectId={record} viewerScope="own:group" />);
  fireEvent.click(screen.getByRole('button', { name: 'Guardar na Memória Viva' }));
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('recupera a memória guardada quando a primeira resposta da rede se perde', async () => {
  const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ id: record, message: 'Memória privada recuperada.' }));
  renderForm(fetcher);
  await screen.findByRole('link', { name: 'Abrir memória' });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls[0]).toEqual(fetcher.mock.calls[1]);
});

it('mantém a recusa explícita e não reenvia depois de revogação', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ message: 'Conversa indisponível.' }, { status: 404 }));
  renderForm(fetcher);
  expect((await screen.findByRole('alert')).textContent).toBe('Conversa indisponível.');
  expect(fetcher).toHaveBeenCalledTimes(1);
});
