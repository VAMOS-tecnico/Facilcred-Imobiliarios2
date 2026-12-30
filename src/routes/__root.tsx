import {HeadContent,Outlet,Scripts,createRootRoute} from '@tanstack/react-router'
import stylesheet from '../styles.css?url'
const title='Fácilcred Imobiliários | Imóveis em Moçambique', description='Encontre casas e apartamentos para comprar ou arrendar em Moçambique. Consulte preços em meticais e anuncie o seu imóvel.'
export const Route=createRootRoute({head:()=>({meta:[{charSet:'utf-8'},{name:'viewport',content:'width=device-width, initial-scale=1'},{title},{property:'og:title',content:title},{name:'description',content:description},{property:'og:description',content:description}],links:[{rel:'stylesheet',href:stylesheet}]}),component:()=> <html lang="pt-MZ"><head><HeadContent/></head><body><Outlet/><Scripts/></body></html>})
