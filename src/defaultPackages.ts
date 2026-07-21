import { Package } from './types';

export const DEFAULT_PACKAGES: Omit<Package, 'createdAt'>[] = [
  { id: 'd25', name: '25 Diamond', price: 25, type: 'diamond' },
  { id: 'd50', name: '50 Diamond', price: 45, type: 'diamond' },
  { id: 'd115', name: '115 Diamond', price: 90, type: 'diamond' },
  { id: 'd240', name: '240 Diamond', price: 180, type: 'diamond' },
  { id: 'd355', name: '355 Diamond', price: 260, type: 'diamond' },
  { id: 'd480', name: '480 Diamond', price: 350, type: 'diamond' },
  { id: 'd505', name: '505 Diamond', price: 370, type: 'diamond' },
  { id: 'd610', name: '610 Diamond', price: 450, type: 'diamond' },
  { id: 'd725', name: '725 Diamond', price: 530, type: 'diamond' },
  { id: 'd1240', name: '1240 Diamond', price: 890, type: 'diamond' },
  { id: 'd2530', name: '2530 Diamond', price: 1750, type: 'diamond' },
  { id: 'd5060', name: '5060 Diamond', price: 3450, type: 'diamond' },
  { id: 'd7590', name: '7590 Diamond', price: 5150, type: 'diamond' },
  { id: 'd10120', name: '10120 Diamond', price: 6850, type: 'diamond' },
  { id: 'd12650', name: '12650 Diamond', price: 8550, type: 'diamond' },
  { id: 'm_weekly', name: 'Weekly Membership', price: 160, type: 'membership' },
  { id: 'm_monthly', name: 'Monthly Membership', price: 750, type: 'membership' },
  { id: 'm_lite', name: 'Weekly Lite', price: 60, type: 'membership' }
];
