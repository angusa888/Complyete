import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
export function Heading({title,description}:{title:string;description:string}){return <PageHeader title={title} description={description}/>}
export function Card({title,children,id}:{title:string;children:React.ReactNode;id?:string}){return <section className="card" id={id}><h2>{title}</h2>{children}</section>}
export function Empty({children}:{children:React.ReactNode}){return <div className="empty">{children}</div>}
export function ErrorNotice({error}:{error?:string|null}){return error?<div className="notice error" role="alert">{error}</div>:null}
export function ProjectLink({id,title}:{id:string;title:string}){return <Link href={`/projects/${id}`}>{title}</Link>}
