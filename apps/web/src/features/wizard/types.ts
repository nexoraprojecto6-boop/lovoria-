import type { Experience, ProjectContent, Personalization, PlanCode, ProjectStatus } from '@lovoria/shared';
import type { MediaDto } from '@/lib/api';

export interface ProjectDto {
  id: string; status: ProjectStatus; planCode: PlanCode; title: string; giverName: string; receiverName: string; relationship: string; occasion: string; specialDate: string;
  language: 'pt' | 'en' | 'es' | 'fr'; introMessage: string; content: ProjectContent; personalization: Personalization; experience: Experience | null; aiConsent: boolean;
  template: { slug: string; name: string; style: string; minPlan: PlanCode; category: string; features: string[] };
  media: MediaDto[];
  gift: { slug: string; status: string; expiresAt: string | null; publishedAt: string; protected: boolean; viewCount: number } | null;
}
export interface PlanDto { code: PlanCode; name: string; priceKz: number; tagline: string; features: string[]; limits: { photos: number; videos: number; audios: number } }

export interface LiveData { receiver: string; relation: string; giver: string; occasion: string; date: string; opening: string }

export interface StepProps {
  setLive?: (p: Partial<LiveData>) => void;
  project: ProjectDto;
  plans: PlanDto[];
  patch: (data: Record<string, unknown>) => Promise<ProjectDto>;
  reload: () => Promise<void>;
  setProject: (p: ProjectDto) => void;
  next: () => void;
  back: () => void;
}
