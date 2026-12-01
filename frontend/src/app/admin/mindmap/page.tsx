'use client';
import {AppShell} from '../../../components/AppShell';
import {Guard} from '../../../components/Guard';
import {useApi,useAuth} from '../../../contexts/AuthContext';
import Workspace from '../../../components/mindmap/Workspace';
import type {Transport} from '../../../components/mindmap/Editor';
import '../../../components/mindmap/mindmap.css';
export default function MindMapPage(){
 const {token,user}=useAuth(),api=useApi(token);
 const transport:Transport=(path,body,method)=>api('/editorial/'+path,{method:method||(body===undefined?'GET':'POST'),...(body===undefined?{}:{body:JSON.stringify(body)})});
 return <Guard><AppShell><Workspace key={user?.tenantId} transport={transport} brand="Temas del equipo" topics={['Proyectos y servicios','Ideas de contenido','Campañas y redes']} authors={[user?.name||'Equipo']} editorLinks={[{label:'Mailing y redes sociales',href:'/admin/mail'}]}/></AppShell></Guard>;
}
