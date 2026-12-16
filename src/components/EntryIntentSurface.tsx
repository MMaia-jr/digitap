import Link from 'next/link';
import { entrySurface, type ViewerKind } from '../lib/intent/intent-surface';
import styles from './EntryIntentSurface.module.css';

/**
 * Aprofundamento por intenção da home: seis ações reais da candidata,
 * complexidade (Memória Viva, capacidades, Encontros, Biblioteca) só no
 * caminho escolhido. TxAI guia sem roubar foco; nada é criado ao abrir.
 */
export function EntryIntentSurface({ viewer }: { viewer: ViewerKind }) {
  const surface = entrySurface(viewer);
  return (
    <section className={styles.surface} aria-labelledby="intencao-titulo" data-entry-intent-surface>
      <p className={styles.eyebrow}>TxAI · {surface.signature}</p>
      <h2 id="intencao-titulo">{surface.question}</h2>
      <div className={styles.grid} role="group" aria-label="Intenções de realização">
        {surface.actions.map((action) => {
          const id = `intencao-${action.intent.id}-descricao`;
          if (!action.ok) {
            return (
              <div className={styles.action} key={action.intent.id}>
                <Link className={styles.link} href={action.fallbackHref} aria-describedby={id}>
                  {action.intent.label}
                </Link>
                <p id={id}>{action.message}</p>
              </div>
            );
          }
          return (
            <div className={styles.action} key={action.intent.id}>
              <Link className={styles.link} href={action.href} aria-describedby={id}>
                {action.intent.label}
              </Link>
              <p id={id}>{action.gated ? action.message : action.intent.prompt}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
