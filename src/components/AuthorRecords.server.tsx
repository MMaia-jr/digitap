import {authorRecords} from '../lib/activities/author-records.server';
import {editablePresences} from '../lib/queries/profiles.server';
import {AuthorRecords} from './AuthorRecords';

export async function ActivityAuthorRecords({activityId}:{activityId:string}) {
 const [records,presences]=await Promise.all([
  authorRecords.list(activityId).catch(()=>null),
  editablePresences().catch(()=>null),
 ]);
 if(!records)return null;
 return <AuthorRecords activityId={activityId} initialRecords={records} presences={presences??[]}/>;
}
