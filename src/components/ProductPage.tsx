import type { ReactNode } from 'react';

/** Shared composition; domain, authorization and actions remain with each route. */
export function ProductIntro({ eyebrow, title, description, actions, titleId }: {
  eyebrow: string; title: string; description?: ReactNode; actions?: ReactNode; titleId?: string;
}) {
  return <div className="product-intro">
    <div><p className="eyebrow">{eyebrow}</p><h1 id={titleId}>{title}</h1>
      {description && <div className="product-lead">{description}</div>}</div>
    {actions && <div className="product-intro-actions">{actions}</div>}
  </div>;
}

export function ProductPage({ eyebrow, title, description, actions, children, aside, surface = false }: {
  eyebrow: string; title: string; description?: ReactNode; actions?: ReactNode;
  children: ReactNode; aside?: ReactNode; surface?: boolean;
}) {
  return <section className="product-page">
    <ProductIntro eyebrow={eyebrow} title={title} description={description} actions={actions}/>
    <div className={aside ? 'product-layout' : 'product-body'}>
      <div className={surface ? 'product-content product-surface' : 'product-content'}>{children}</div>
      {aside && <aside className="product-aside">{aside}</aside>}
    </div>
  </section>;
}

export function ProductEmpty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="product-empty"><div>{children}</div>{action && <div className="actions">{action}</div>}</div>;
}
