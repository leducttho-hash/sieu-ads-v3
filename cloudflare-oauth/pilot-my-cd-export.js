/* My approved website-registration policy applies to new ADS and Scale CĐ.
 * Only these conversion fields may differ from the ordinary Scale clone. */
function pilotRepairMyCdWebsiteExportsV2(state=db){
  return pilotRepairMyCdWebsiteConfig(state,'pilotCdWebsiteExportsV2',2);
}
function pilotMyCdWebsiteScope(){return user().id==='Mynnh'&&wh().id==='tieu-hoc'&&db.session.channel==='CD';}
function pilotMyCdWebsiteSettings(){
  const fields=user().templates?.['tieu-hoc|CD']?.payload?.fields||[],values={},errors=[];
  for(const column of Object.keys(PILOT_MY_CD_WEBSITE_FIELDS)){
    const matches=fields.filter(field=>field.columnName===column&&field.enabled&&!field.archived);
    if(matches.length!==1||matches[0].source!=='FIXED'||!String(matches[0].fixedValue??'').trim()){
      errors.push('Cấu hình CĐ My · '+column+': cần một giá trị cố định đang bật trong mẫu Active.');continue;
    }
    values[column]=String(matches[0].fixedValue).trim();
  }
  for(const column of ['Campaign Objective','Campaign Bid Strategy','Destination Type','Optimization Goal','Optimized Event']){
    if(values[column]&&values[column]!==PILOT_MY_CD_WEBSITE_FIELDS[column])errors.push('Cấu hình CĐ My · '+column+': cần '+PILOT_MY_CD_WEBSITE_FIELDS[column]+'.');
  }
  for(const column of ['Optimized Conversion Tracking Pixels','Conversion Tracking Pixels'])if(values[column]&&!/^tp:\d+$/.test(values[column]))errors.push('Cấu hình CĐ My · '+column+': pixel không hợp lệ.');
  if(values['Optimized Conversion Tracking Pixels']&&values['Conversion Tracking Pixels']&&values['Optimized Conversion Tracking Pixels']!==values['Conversion Tracking Pixels'])errors.push('Cấu hình CĐ My: hai trường pixel phải cùng ID.');
  return {values,errors};
}
function pilotMyCdWebsiteHeaders(headers,values){return [...headers,...Object.keys(values).filter(column=>!headers.includes(column))];}
function pilotMyCdWebsiteRows(rows,values){return rows.map(row=>({...row,...values}));}
function pilotMyCdScaleCreativeEvidence(row){
  if(String(row['Story ID']??'').trim())return true;
  if(['Body','Title','Link','Image Hash','Image File Name','Video ID','Video File Name'].some(column=>String(row[column]??'').trim()))return true;
  return C.deriveScaleSourceItems([row]).some(item=>String(item.postId||'').trim());
}
const pilotMyCdOriginalBuildData=buildData;
buildData=function(...args){
  const result=pilotMyCdOriginalBuildData(...args);if(!pilotMyCdWebsiteScope())return result;
  const settings=pilotMyCdWebsiteSettings(),errors=[...new Set([...result.errors,...settings.errors])];
  return {...result,headers:pilotMyCdWebsiteHeaders(result.headers,settings.values),rows:pilotMyCdWebsiteRows(result.rows,settings.values),errors,ready:result.ready&&!errors.length};
};
const pilotMyCdOriginalScaleData=scaleData;
scaleData=function(...args){
  const result=pilotMyCdOriginalScaleData(...args);if(!pilotMyCdWebsiteScope())return result;
  const settings=pilotMyCdWebsiteSettings(),errors=[...result.errors,...settings.errors];
  for(const [index,row]of (result.generatedRows||[]).entries())if(!pilotMyCdScaleCreativeEvidence(row))errors.push('Scale My · dòng '+(index+1)+': nguồn thiếu nội dung/media hoặc Post ID. Xuất lại cấu hình Meta đầy đủ; không tự tạo nội dung thay nguồn.');
  const canExport=result.canExport&&!errors.length;
  return {...result,headers:pilotMyCdWebsiteHeaders(result.headers,settings.values),
    generatedRows:pilotMyCdWebsiteRows(result.generatedRows||[],settings.values),
    exportRows:canExport?pilotMyCdWebsiteRows(result.exportRows||[],settings.values):[],errors:[...new Set(errors)],canExport};
};
// The actual export action performs a second clone-integrity check. Permit only
// the approved conversion exception there; retain every other original check.
const pilotMyCdOriginalScaleIntegrity=C.validateScaleCdOutputAgainstSources;
C.validateScaleCdOutputAgainstSources=function(source,requests,rows){
  const failures=pilotMyCdOriginalScaleIntegrity(source,requests,rows);
  if(!pilotMyCdWebsiteScope())return failures;
  const settings=pilotMyCdWebsiteSettings();
  if(settings.errors.length)return [...failures,{adId:'',copyIndex:0,differences:[{field:'My CĐ configuration',error:settings.errors.join(' | ')}]}];
  const remaining=failures.map(failure=>({...failure,differences:failure.differences.filter(diff=>!Object.prototype.hasOwnProperty.call(settings.values,diff.field))})).filter(failure=>failure.differences.length);
  for(const [index,row]of rows.entries()){
    const differences=Object.entries(settings.values).filter(([field,value])=>String(row[field]??'')!==value).map(([field,value])=>({field,sourceValue:value,outputValue:row[field]}));
    if(differences.length)remaining.push({adId:String(row['Ad ID']||''),copyIndex:index+1,outputCampaignName:String(row['Campaign Name']||''),differences});
  }
  return remaining;
};
