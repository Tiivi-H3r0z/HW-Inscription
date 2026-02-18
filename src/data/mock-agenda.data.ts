
export interface ActivityType {
  id: string;
  name: string;
  capacity: number;
}

export interface Occurrence {
  id: string;
  activityTypeId: string;
  start: Date;
  end: Date;
  enrolledCount: number;
}

export interface HierarchyNode {
  id: string;
  name: string;
  type: 'category' | 'subcategory' | 'activity';
  children?: HierarchyNode[];
  activityData?: ActivityType;
}

export const ACTIVITY_TYPES: ActivityType[] = [
  { id: 'kine', name: 'Kinésithérapie', capacity: 8 },
  { id: 'ergo', name: 'Ergothérapie', capacity: 10 },
  { id: 'psycho', name: 'Psychomotricité', capacity: 10 },
  { id: 'act-phys', name: 'Activité physique adaptée', capacity: 12 },
  { id: 'marche', name: 'Groupe de marche', capacity: 15 },
  { id: 'petanque', name: 'Pétanque', capacity: 16 },
  { id: 'memoire', name: 'Atelier mémoire', capacity: 12 },
  { id: 'stim-cog', name: 'Stimulation cognitive', capacity: 10 },
  { id: 'jeux-societe', name: 'Jeux de société', capacity: 12 },
  { id: 'art', name: 'Art-thérapie', capacity: 12 },
  { id: 'peinture', name: 'Peinture', capacity: 10 },
  { id: 'musique', name: 'Musicothérapie', capacity: 15 }
];

const getAct = (id: string) => ACTIVITY_TYPES.find(a => a.id === id)!;

export const ACTIVITY_HIERARCHY: HierarchyNode[] = [
  {
    id: 'physique', name: 'Rééducation & Physique', type: 'category', children: [
      {
        id: 'soins', name: 'Soins de Rééducation', type: 'subcategory', children: [
          { id: 'kine', name: 'Kinésithérapie', type: 'activity', activityData: getAct('kine') },
          { id: 'ergo', name: 'Ergothérapie', type: 'activity', activityData: getAct('ergo') },
          { id: 'psycho', name: 'Psychomotricité', type: 'activity', activityData: getAct('psycho') }
        ]
      },
      {
        id: 'sport', name: 'Sport & Mouvement', type: 'subcategory', children: [
          { id: 'act-phys', name: 'Activité physique adaptée', type: 'activity', activityData: getAct('act-phys') },
          { id: 'marche', name: 'Groupe de marche', type: 'activity', activityData: getAct('marche') },
          { id: 'petanque', name: 'Pétanque', type: 'activity', activityData: getAct('petanque') }
        ]
      }
    ]
  },
  {
    id: 'cognitif', name: 'Cognitif & Social', type: 'category', children: [
      {
        id: 'stim', name: 'Stimulation', type: 'subcategory', children: [
          { id: 'memoire', name: 'Atelier mémoire', type: 'activity', activityData: getAct('memoire') },
          { id: 'stim-cog', name: 'Stimulation cognitive', type: 'activity', activityData: getAct('stim-cog') }
        ]
      },
      {
        id: 'social', name: 'Vie Sociale', type: 'subcategory', children: [
          { id: 'jeux-societe', name: 'Jeux de société', type: 'activity', activityData: getAct('jeux-societe') }
        ]
      }
    ]
  },
  {
    id: 'culturel', name: 'Arts & Culture', type: 'category', children: [
      {
        id: 'art-exp', name: 'Expression', type: 'subcategory', children: [
          { id: 'art', name: 'Art-thérapie', type: 'activity', activityData: getAct('art') },
          { id: 'peinture', name: 'Peinture', type: 'activity', activityData: getAct('peinture') },
          { id: 'musique', name: 'Musicothérapie', type: 'activity', activityData: getAct('musique') }
        ]
      }
    ]
  }
];

export function getActivitiesFromNode(node: HierarchyNode): ActivityType[] {
  if (node.type === 'activity' && node.activityData) return [node.activityData];
  let results: ActivityType[] = [];
  if (node.children) {
    for (const child of node.children) results = results.concat(getActivitiesFromNode(child));
  }
  return results;
}

export function generateMockScheduleForList(activities: ActivityType[]): Occurrence[] {
  let allOccurrences: Occurrence[] = [];
  for (const act of activities) {
    allOccurrences = allOccurrences.concat(generateMockSchedule(act));
  }
  return allOccurrences.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function generateMockSchedule(activity: ActivityType): Occurrence[] {
  const occs: Occurrence[] = [];
  const now = new Date();
  const frequency = 0.4 + (Math.random() * 0.4); 
  let occurrenceCounter = 0;
  
  for (let d = 1; d <= 30; d++) {
    const currentDate = new Date(now);
    currentDate.setDate(now.getDate() + d);
    if (Math.random() > frequency) continue;
    
    occurrenceCounter++;
    
    const start = new Date(currentDate);
    start.setHours(9 + Math.floor(Math.random() * 8), Math.random() > 0.5 ? 30 : 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + 1);

    let enrolledCount;
    if (occurrenceCounter % 2 === 0) {
      enrolledCount = activity.capacity;
    } else {
      enrolledCount = Math.floor(Math.random() * activity.capacity);
    }

    occs.push({
      id: `${activity.id}-${d}`,
      activityTypeId: activity.id,
      start,
      end,
      enrolledCount: enrolledCount
    });
  }
  return occs;
}
