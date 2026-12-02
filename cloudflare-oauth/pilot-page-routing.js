/* Normalize source Page labels in My/Huyen's existing routing scopes only.
 * Keep raw Sheet cells, saved Registry memberships and manual choices unchanged. */
function pilotPageSourceLabel(value){
  return String(value??'').normalize('NFKC')
    .replace(/(?:^|\s+|\s*\(\s*)cap\s+no\s+media\s*\)?\s*$/iu,'')
    .replace(/\s+(?=page\b)/giu,' / ')
    .replace(/\s*\/\s*/gu,' / ')
    .replace(/(?:\s*\/\s*){2,}/gu,' / ')
    .replace(/\s+/gu,' ').trim();
}
const pilotPageOriginalTypeMatches=profilePageTypeMatches;
profilePageTypeMatches=function(raw,reg=registry()){
  if(!profilePageRoutingEnabled())return pilotPageOriginalTypeMatches(raw,reg);
  const norm=value=>C.normalizePageTypeLabel(pilotPageSourceLabel(value)),label=norm(raw);
  return label?reg.pageTypes.filter(type=>[type.name,type.code,...(type.aliases||[])].some(value=>norm(value)===label)):[];
};
const pilotPageOriginalEvidence=profilePageEvidence;
profilePageEvidence=function(label,evidence){
  if(!profilePageRoutingEnabled())return pilotPageOriginalEvidence(label,evidence);
  const direct=evidence.pageId||evidence.page&&registry().pages.some(page=>[page.name,...(page.aliases||[])].some(name=>C.normalizePageTypeLabel(name)===C.normalizePageTypeLabel(label)));
  if(direct)return pilotPageOriginalEvidence(label,evidence);
  return pilotPageOriginalEvidence(pilotPageSourceLabel(label),evidence);
};
