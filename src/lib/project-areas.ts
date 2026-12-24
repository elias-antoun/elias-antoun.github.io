export const AREAS = ['AI & vision', 'Robotics', 'Hardware', 'Software'] as const;
export type Area = (typeof AREAS)[number];

/** Which filter each project answers to, by content folder. Some answer to two. */
export const projectAreas: Record<string, Area[]> = {
  '8085-microprocessor': ['Hardware'],
  'academy-object-detection': ['AI & vision'],
  'brain-bits': ['Hardware'],
  'clinic-management-system': ['Software'],
  'devpulse-agentic-workspace': ['Software'],
  'ds-project': ['Software'],
  'fire-x': ['Robotics', 'Hardware'],
  'hand-gesture-car': ['AI & vision', 'Robotics'],
  'hardware-adaptive-camera': ['AI & vision', 'Hardware'],
  'inmind-cnn': ['AI & vision'],
  'license-plate-recognition': ['AI & vision'],
  'mips-control-unit': ['Hardware'],
  'multi-sensor-imu-pipeline': ['Robotics'],
  'pinball-scoring-system': ['Hardware'],
  roboleague: ['Software'],
  'robot-perception-manager': ['Robotics'],
  'smart-treadmill': ['Hardware'],
  'travel-agency': ['Software'],
};
