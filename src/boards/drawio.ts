/** Where draw.io is loaded from. Self-hosted (docker compose, port 8081) is preferred; diagrams.net is the fallback. */
export const LOCAL_DRAWIO = 'http://localhost:8081'
export const PUBLIC_DRAWIO = 'https://embed.diagrams.net'

/**
 * URL for draw.io's embed mode. Messages go over postMessage with the JSON protocol;
 * libs opens the AWS and Azure icon sets on the left.
 */
export function embedUrl(base: string) {
  const q = new URLSearchParams({
    embed: '1', proto: 'json', spin: '1', ui: 'dark', lang: 'pt-br', libraries: '1', noSaveBtn: '1', saveAndExit: '0', noExitBtn: '1',
    libs: 'general;aws4;azure;network',
  })
  return `${base.replace(/\/$/, '')}/?${q}`
}

/** Starter diagram: user -> server -> database, the shape almost every answer begins with. */
export const STARTER_XML = `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
<mxCell id="u" value="Usuários" style="shape=mxgraph.aws4.users;strokeColor=none;labelPosition=center;verticalLabelPosition=bottom;align=center;verticalAlign=top;" vertex="1" parent="1"><mxGeometry x="40" y="80" width="60" height="60" as="geometry"/></mxCell>
<mxCell id="s" value="Servidor (API)" style="rounded=1;whiteSpace=wrap;fillColor=#e1d5e7;strokeColor=#9673a6;" vertex="1" parent="1"><mxGeometry x="200" y="80" width="140" height="60" as="geometry"/></mxCell>
<mxCell id="d" value="Banco de dados" style="shape=cylinder3;whiteSpace=wrap;boundedLbl=1;size=12;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1"><mxGeometry x="440" y="70" width="110" height="80" as="geometry"/></mxCell>
<mxCell id="e1" value="HTTP" style="endArrow=block;" edge="1" parent="1" source="u" target="s"><mxGeometry relative="1" as="geometry"/></mxCell>
<mxCell id="e2" value="SQL" style="endArrow=block;" edge="1" parent="1" source="s" target="d"><mxGeometry relative="1" as="geometry"/></mxCell>
</root></mxGraphModel>`
