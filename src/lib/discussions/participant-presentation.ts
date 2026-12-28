export type TechnologyDeclaration = {
  provider?: string; model?: string; version?: string; environment?: string;
};

// Technology is an optional statement, never proof of origin or permission.
export function describeTechnology(info?: TechnologyDeclaration | null) {
  const labels=[info?.provider,info?.model,info?.version,info?.environment].filter(Boolean).join(' · ');
  return (labels ? 'Tecnologia informada pelo cliente — '+labels+'. ' : 'Tecnologia não informada. ')+
    'Não foi possível verificar o fornecedor ou modelo.';
}
