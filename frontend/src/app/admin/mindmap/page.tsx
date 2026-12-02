'use client';
import {useCallback} from 'react';
import {useI18n} from '../../../contexts/I18nContext';
import {AppShell} from '../../../components/AppShell';
import {Guard} from '../../../components/Guard';
import {useApi,useAuth} from '../../../contexts/AuthContext';
import Workspace from '../../../components/mindmap/Workspace';
import type {Transport} from '../../../components/mindmap/Editor';
import '../../../components/mindmap/mindmap.css';
export default function MindMapPage(){
 const {token,user}=useAuth(),api=useApi(token);
 const {language}=useI18n();
 const transport:Transport=useCallback((path,body,method)=>api('/editorial/'+path,{method:method||(body===undefined?'GET':'POST'),...(body===undefined?{}:{body:JSON.stringify(body)})}),[api]);
 return <Guard><AppShell><Workspace key={`${user?.tenantId}:${token}`} transport={transport} brand={user?.tenantName||'Temas del equipo'} language={language} manageHref="/admin/mindmap/access" topics={['Proyectos y servicios','Ideas de contenido','Campañas y redes']} authors={[user?.name||'Equipo']} editorLinks={[{label:'Mailing y redes sociales',href:'/admin/mail'}]}/></AppShell></Guard>;
}
