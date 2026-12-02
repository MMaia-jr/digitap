import { ManagedPortfolioMedia } from './ManagedPortfolioMedia';
import Link from 'next/link';
import { saveBio, createProject, savePublicChannel } from '../app/dashboard/actions';
import type { Project } from '../lib/queries/projects.server';
import { CommunityIcon } from './CommunityIcons';

type PresentationSubject = {
  id: string;
  bio: string | null;
  tipo?: string;
  organizacao_legada_id?: string | null;
  canal_publico?: string | null;
};

export function PublisherPresentation({ subject, projects, personal = false, inPresence = false }: {
  subject: PresentationSubject;
  projects: Project[];
  personal?: boolean;
  inPresence?: boolean;
}) {
  return <>
    <section className="workspace-panel bio-editor">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{personal ? 'Sua voz, sua história' : 'Identidade e propósito'}</p>
          <h2>{personal ? 'Bio Pessoal' : 'Bio Institucional'}</h2>
        </div>
        <CommunityIcon name="leaf"/>
      </div>
      <p>{personal ? 'Conte quem você é, seus saberes e o que move sua atuação.' : 'Apresente a missão, o território e a história que dão sentido ao trabalho de vocês.'} Este texto aparece no portfólio público.</p>
      <form action={saveBio}>
        {inPresence && <input type="hidden" name="contexto" value="presenca"/>}
        <input type="hidden" name="sujeito_id" value={subject.id}/>
        <div className="field">
          <label htmlFor="bio">{personal ? 'Sua apresentação' : 'Sobre a organização ou coletivo'}</label>
          <textarea id="bio" name="bio" rows={4} maxLength={5000} defaultValue={subject.bio ?? ''}/>
        </div>
        <button type="submit">Salvar bio</button>
      </form>

      {subject.tipo === 'organizacao' && subject.organizacao_legada_id && <form action={savePublicChannel} className="public-channel-editor">
        {inPresence && <input type="hidden" name="contexto" value="presenca"/>}
        <input type="hidden" name="sujeito_id" value={subject.id}/>
        <div className="field">
          <label htmlFor="canal-publico">Link externo público (opcional)</label>
          <input id="canal-publico" name="canal_publico" type="url" maxLength={2048} defaultValue={subject.canal_publico ?? ''} placeholder="https://…"/>
          <p className="hint">Este link aparece no portfólio público. O DigItap não verifica sua titularidade. Deixe vazio e salve para removê-lo.</p>
        </div>
        <button type="submit">Salvar canal público</button>
      </form>}
    </section>

    <ManagedPortfolioMedia subjectId={subject.id} subjectType={subject.tipo==='organizacao'||subject.tipo==='coletivo_informal'?subject.tipo:'pessoa_fisica'}/>

    {<section className="workspace-panel projects-panel" aria-labelledby="meus-projetos">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Ideias que criam raízes</p>
          <h2 id="meus-projetos">{personal?'Minhas iniciativas e acervos':'Meus Projetos'}</h2>
        </div>
        <span className="pill">{projects.length} {projects.length === 1 ? 'projeto' : 'projetos'}</span>
      </div>
      <p>Reúna encontros, oficinas e ações em uma história comum.</p>{personal&&<p>A titularidade permite cuidar deste espaço. Ela não constitui pessoa jurídica nem mandato para representar um movimento ou instituição.</p>}
      <details className="project-create">
        <summary className="button">Criar novo projeto</summary>
        <form action={createProject}>
          {inPresence && <input type="hidden" name="contexto" value="presenca"/>}
        <input type="hidden" name="sujeito_id" value={subject.id}/>
          <div className="field">
            <label htmlFor="projeto-titulo">Título do projeto</label>
            <input id="projeto-titulo" name="titulo" minLength={3} maxLength={180} required/>
          </div>
          <div className="field">
            <label htmlFor="projeto-descricao">Descrição</label>
            <textarea id="projeto-descricao" name="descricao" maxLength={5000} rows={3}/>
          </div>
          <div className="field">
            <label htmlFor="projeto-ano">Ano</label>
            <input id="projeto-ano" name="ano" type="number" min={1900} max={2200} defaultValue={new Date().getFullYear()} required/>
          </div>
          <button type="submit">Salvar projeto</button>
        </form>
      </details>
      {projects.length ? <ul className="managed-projects">{projects.map(project => <li key={project.id}>
        <span className="project-year">{project.ano}</span>
        <h3>{project.titulo}</h3>
        <p>{project.descricao}</p>
        <span className="hint">Vincule as atividades a este projeto ao criar ou editar.</span>
        <p><Link className="button button-outline" href={'/dashboard/projetos/' + project.id + '/colaboradores'}>Gerenciar Colaboradores</Link></p>
        <p><Link className="button button-outline" href={'/dashboard/projetos/' + project.id + '/necessidades'} aria-label={'Gerenciar necessidades de '+project.titulo}>Gerenciar necessidades</Link></p>
      </li>)}</ul> : <p className="hint">O próximo capítulo começa com o primeiro projeto.</p>}
    </section>}
  </>;
}
