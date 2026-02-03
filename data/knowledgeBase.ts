import { KnowledgeResource, ResourceType } from '../types';
import { ISLAMIC_DATA } from './IslamicScripturesData';
import { HINDU_DATA } from './HinduScripturesData';

export const KNOWLEDGE_BASE: KnowledgeResource[] = [
  ...ISLAMIC_DATA,
  ...HINDU_DATA
];

export const getRandomInspiration = (): KnowledgeResource => {
  return KNOWLEDGE_BASE[Math.floor(Math.random() * KNOWLEDGE_BASE.length)];
};

export const getRandomByType = (type: ResourceType): KnowledgeResource | null => {
  const filtered = KNOWLEDGE_BASE.filter(r => r.type === type);
  if (!filtered.length) return null;
  return filtered[Math.floor(Math.random() * filtered.length)];
};