export const MAX_GENERATIONS=3;
export function draftIsVisible(status:string){return status==='First Draft Ready for Client Review'||status==='Delivered';}
export function reviewIsAllowed(status:string,approved:boolean,downloaded:boolean){return status==='Delivered'&&approved&&downloaded;}
export function outputSize(slug:string,size?:string):[number,number]{return slug==='facebook-banner'?[820,312]:slug==='instagram-post'&&size==='story'?[1080,1920]:[1080,1080];}