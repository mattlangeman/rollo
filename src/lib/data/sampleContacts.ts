import type { Contact } from '$lib/types/contact';

// Helper to create dates relative to today
function daysAgo(days: number): Date {
	return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
	return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export const sampleContacts: Contact[] = [
	// Active contacts with various urgency levels
	{
		id: '1',
		name: 'Sarah Chen',
		photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(42), // Very overdue
		nextDue: daysAgo(12),
		skipCount: 0,
		source: 'device',
		partner: { name: 'Mike', occupation: 'Software Engineer' },
		kids: [
			{ name: 'Emma', birthYear: 2017, notes: 'Loves dinosaurs, wants to be a paleontologist' },
			{ name: 'Liam', birthYear: 2020, notes: 'Just started preschool, shy around new people' }
		],
		work: 'Product lead at Stripe',
		location: 'San Francisco',
		howWeMet: 'College roommate',
		preferredMethod: 'text',
		notes: 'Thinking about leaving Stripe for a startup. Ask how that decision is going.',
		contactHistory: [
			{ id: 'h1', date: daysAgo(42), method: 'call', note: 'Talked about her potential job change' }
		]
	},
	{
		id: '2',
		name: 'Marcus Webb',
		photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(38),
		nextDue: daysAgo(8),
		skipCount: 1,
		source: 'device',
		work: 'Freelance photographer',
		location: 'Brooklyn, NY',
		howWeMet: 'Friend of Jake',
		preferredMethod: 'call',
		notes: 'Working on a documentary project about urban gardens.',
		contactHistory: [{ id: 'h2', date: daysAgo(38), method: 'text' }]
	},
	{
		id: '3',
		name: 'Elena Rodriguez',
		photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(25),
		nextDue: daysFromNow(5),
		skipCount: 0,
		source: 'device',
		partner: { name: 'Carlos' },
		pets: ['Luna (golden retriever)'],
		work: 'ER nurse',
		location: 'Austin, TX',
		howWeMet: 'Yoga class',
		preferredMethod: 'in-person',
		contactHistory: [
			{ id: 'h3', date: daysAgo(25), method: 'in-person', note: 'Coffee catch-up, talked about her wedding plans' }
		]
	},
	{
		id: '4',
		name: 'James Liu',
		photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'weekly',
		lastContacted: daysAgo(4),
		nextDue: daysFromNow(3),
		skipCount: 0,
		source: 'device',
		work: 'Co-founder at TechStartup',
		location: 'Seattle',
		howWeMet: 'YC batch',
		preferredMethod: 'text',
		notes: 'Raising Series A, might need intros to investors.',
		contactHistory: [{ id: 'h4', date: daysAgo(4), method: 'call' }]
	},
	{
		id: '5',
		name: 'Priya Sharma',
		photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(45),
		nextDue: daysAgo(15),
		skipCount: 2,
		source: 'device',
		partner: { name: 'Raj', occupation: 'Doctor' },
		kids: [{ name: 'Anika', birthYear: 2022, notes: 'Born in March, named after grandmother' }],
		work: 'Data scientist at Google',
		location: 'Mountain View',
		howWeMet: 'Grad school',
		preferredMethod: 'email',
		notes: 'Just had a baby! Send congrats.',
		contactHistory: [{ id: 'h5', date: daysAgo(45), method: 'email' }]
	},
	{
		id: '6',
		name: 'Tom Bradley',
		photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
		state: 'active',
		cadence: 'weekly',
		lastContacted: daysAgo(5),
		nextDue: daysFromNow(2),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h6', date: daysAgo(5), method: 'text' }]
	},
	{
		id: '7',
		name: 'Anna Kowalski',
		photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=face',
		state: 'active',
		cadence: 'weekly',
		lastContacted: daysAgo(3),
		nextDue: daysFromNow(4),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h7', date: daysAgo(3), method: 'in-person' }]
	},
	{
		id: '8',
		name: 'David Park',
		photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(12),
		nextDue: daysFromNow(18),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h8', date: daysAgo(12), method: 'call' }]
	},
	{
		id: '9',
		name: 'Michelle Torres',
		photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop&crop=face',
		state: 'active',
		cadence: 'weekly',
		lastContacted: daysAgo(5),
		nextDue: daysFromNow(2),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h9', date: daysAgo(5), method: 'text' }]
	},
	{
		id: '10',
		name: 'Ryan O\'Connor',
		photo: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?w=100&h=100&fit=crop&crop=face',
		state: 'active',
		cadence: 'monthly',
		lastContacted: daysAgo(28),
		nextDue: daysFromNow(2),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h10', date: daysAgo(28), method: 'video' }]
	},
	{
		id: '11',
		name: 'Lisa Huang',
		photo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=100&h=100&fit=crop&crop=face',
		state: 'active',
		cadence: 'quarterly',
		lastContacted: daysAgo(60),
		nextDue: daysFromNow(30),
		skipCount: 0,
		source: 'device',
		contactHistory: [{ id: 'h11', date: daysAgo(60), method: 'in-person' }]
	},

	// Someday contacts
	{
		id: '12',
		name: 'Alex Kim',
		photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop&crop=face',
		state: 'someday',
		skipCount: 0,
		source: 'device',
		contactHistory: []
	},
	{
		id: '13',
		name: 'Jordan Hayes',
		state: 'someday',
		skipCount: 0,
		source: 'manual',
		contactHistory: []
	},

	// Pool contacts
	{
		id: '14',
		name: 'Chris Martin',
		state: 'pool',
		skipCount: 0,
		source: 'device',
		contactHistory: []
	},
	{
		id: '15',
		name: 'Sam Wilson',
		state: 'pool',
		skipCount: 0,
		source: 'device',
		contactHistory: []
	}
];
