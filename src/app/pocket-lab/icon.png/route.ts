import { createElement } from "react";
import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(createElement("div", {style:{width:"100%",height:"100%",display:"flex",background:"#181818",alignItems:"center",justifyContent:"center",flexDirection:"column",color:"#f5efe3",fontSize:100,fontWeight:700}}, createElement("div",null,"ctrl+"),createElement("div",{style:{color:"#ff5748",fontSize:150}},"♥")), {width:512,height:512});
}
