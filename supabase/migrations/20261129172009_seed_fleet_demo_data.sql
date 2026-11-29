/*
# Seed demo fleet data

1. Purpose
Populate the Smart Fleet Management System with a realistic starter fleet so
the dashboard, map, analytics and reports are populated on first load.

2. Data inserted
- 12 vehicles (mixed active/idle/delayed/offline) positioned around the
  Bengaluru region, with drivers, fuel, temperature and health scores.
- 8 route assignments with planned vs actual paths and arrival estimates.
- 10 alerts across delay, route deviation, maintenance and health types.
- 14 maintenance records (completed history + scheduled reminders).
- No telemetry events seeded; the app streams those live in demo mode.

3. Security
- No policy changes; the migration from create_fleet_tables already governs
  access.

4. Notes
- Routes reference vehicles by the stable `code` column, not by uuid, so the
  seed is reproducible on a fresh database.
- This migration is idempotent: it only inserts when `vehicles` is empty.
*/

INSERT INTO vehicles (code, label, driver_name, driver_phone, status, latitude, longitude, speed_kph, fuel_level_pct, engine_temp_c, odometer_km, health_score)
SELECT * FROM (VALUES
  ('KA-01-F-1204', 'Tata Ace - Refrigerated', 'Ravi Kumar',   '+91 98450 11201', 'active',  12.9716, 77.5946, 54, 72.5, 88,  84210, 92),
  ('KA-05-G-3391', 'Ashok Leyland Dost',      'Suresh Naik',  '+91 98450 11202', 'active',  12.9352, 77.6245, 47, 58.0, 91,  121400, 87),
  ('KA-03-H-7712', 'Eicher Pro 2049',         'Anil Gowda',   '+91 98450 11203', 'delayed', 13.0210, 77.6400, 61, 39.5, 104, 156800, 74),
  ('KA-01-M-5566', 'Mahindra Bolero Pickup',  'Deepak Rao',   '+91 98450 11204', 'active',  12.9121, 77.6446, 39, 81.0, 84,  64800, 95),
  ('KA-09-K-2245', 'Tata 407',                'Farhan Ali',   '+91 98450 11205', 'idle',    12.9980, 77.5500, 0,  64.0, 79,  98350, 90),
  ('KA-02-Q-8890', 'Maruti Super Carry',      'Manoj Hegde',  '+91 98450 11206', 'active',  12.9080, 77.5700, 44, 90.5, 86,  32700, 97),
  ('KA-04-L-6633', 'Ashok Leyland Partner',   'Prakash Shetty','+91 98450 11207','delayed', 13.0500, 77.5900, 28, 22.0, 108, 187300, 61),
  ('KA-51-T-9021', 'Eicher Pro 2055',         'Vinay Sagar',  '+91 98450 11208', 'idle',    12.9600, 77.5200, 0,  55.0, 77,  143900, 82),
  ('KA-01-B-4477', 'Tata Intra V30',          'Imran Khan',   '+91 98450 11209', 'active',  12.9450, 77.6980, 52, 67.5, 90,  75200, 89),
  ('KA-03-N-1188', 'Mahindra Jeeto',          'Ramesh Poojari','+91 98450 11210','offline', 13.1200, 77.6100, 0,  45.0, 74,  210500, 55),
  ('KA-05-R-7702', 'Tata Ace Gold',           'Girish Bhat',  '+91 98450 11211', 'active',  12.8850, 77.6300, 49, 76.0, 87,  58700, 93),
  ('KA-02-S-3360', 'Ashok Leyland Dost+',     'Naveen Dsouza','+91 98450 11212', 'idle',    12.9850, 77.7100, 0,  88.0, 76,  41900, 96)
) AS seed(code, label, driver_name, driver_phone, status, latitude, longitude, speed_kph, fuel_level_pct, engine_temp_c, odometer_km, health_score)
WHERE NOT EXISTS (SELECT 1 FROM vehicles);

INSERT INTO routes (vehicle_id, name, origin, destination, planned_path, actual_path, distance_km, planned_arrival, estimated_arrival, deviation_km, status)
SELECT v.id, r.name, r.origin, r.destination, r.planned_path::jsonb, r.actual_path::jsonb, r.distance_km, r.planned_arrival, r.estimated_arrival, r.deviation_km, r.status
FROM (VALUES
  ('KA-01-F-1204', 'North loop - cold chain', 'Peenya Depot', 'Hebbal Distribution Hub',
   '[[13.0350,77.5150],[13.0500,77.5480],[13.0600,77.5700],[13.0400,77.5900]]',
   '[[13.0350,77.5150],[13.0490,77.5460],[13.0580,77.5680],[13.0400,77.5900]]',
   22.4, now() + interval '95 minutes', now() + interval '102 minutes', 0.4, 'on_route'),
  ('KA-05-G-3391', 'East corridor run', 'Whitefield Cross', 'Koramangala Hub',
   '[[12.9690,77.7500],[12.9600,77.7000],[12.9350,77.6600],[12.9352,77.6245]]',
   '[[12.9690,77.7500],[12.9610,77.7020],[12.9352,77.6245]]',
   31.8, now() + interval '70 minutes', now() + interval '74 minutes', 0.6, 'on_route'),
  ('KA-03-H-7712', 'Airport freight leg', 'Hebbal Yard', 'Kempegowda Airport Cargo',
   '[[13.0350,77.5900],[13.0600,77.6300],[13.1200,77.6800],[13.1980,77.7060]]',
   '[[13.0350,77.5900],[13.0300,77.6010],[13.0210,77.6400]]',
   38.2, now() + interval '55 minutes', now() + interval '96 minutes', 3.1, 'delayed'),
  ('KA-01-M-5566', 'South city delivery', 'Jayanagar Depot', 'Electronic City Gate 2',
   '[[12.9250,77.5900],[12.9100,77.6200],[12.8850,77.6400],[12.8450,77.6600]]',
   '[[12.9250,77.5900],[12.9121,77.6446]]',
   18.6, now() + interval '80 minutes', now() + interval '83 minutes', 0.2, 'on_route'),
  ('KA-04-L-6633', 'North industrial run', 'Yelahanka Base', 'Peenya Industrial Area',
   '[[13.1000,77.5900],[13.0800,77.5700],[13.0500,77.5600],[13.0200,77.5500]]',
   '[[13.1000,77.5900],[13.0680,77.5750],[13.0500,77.5900]]',
   27.9, now() + interval '40 minutes', now() + interval '115 minutes', 5.4, 'deviated'),
  ('KA-01-B-4477', 'East ring delivery', 'Marathahalli', 'Whitefield Station',
   '[[12.9560,77.7010],[12.9690,77.7250],[12.9820,77.7400]]',
   '[[12.9560,77.7010],[12.9450,77.6980]]',
   12.3, now() + interval '48 minutes', now() + interval '58 minutes', 1.2, 'delayed'),
  ('KA-51-T-9021', 'West return leg', 'Rajajinagar Yard', 'Mysore Road Depot',
   '[[12.9900,77.5500],[12.9700,77.5300],[12.9500,77.5100]]',
   '[[12.9900,77.5500]]',
   15.7, now() + interval '35 minutes', now() + interval '35 minutes', 0.0, 'on_route'),
  ('KA-05-R-7702', 'South express parcel', 'Bannerghatta Point', 'Bommasandra Hub',
   '[[12.8900,77.6000],[12.8600,77.6300],[12.8300,77.6800]]',
   '[[12.8900,77.6000],[12.8850,77.6300]]',
   24.5, now() + interval '65 minutes', now() + interval '70 minutes', 0.3, 'on_route')
) AS r(code, name, origin, destination, planned_path, actual_path, distance_km, planned_arrival, estimated_arrival, deviation_km, status)
JOIN vehicles v ON v.code = r.code
WHERE NOT EXISTS (SELECT 1 FROM routes);

INSERT INTO alerts (vehicle_id, type, severity, title, message, created_at)
SELECT v.id, a.type, a.severity, a.title, a.message, a.created_at
FROM (VALUES
  ('KA-03-H-7712', 'delay', 'critical', 'Delivery behind schedule',
   'Airport freight leg is running 41 minutes behind the planned schedule due to congestion on NH-44.', now() - interval '18 minutes'),
  ('KA-04-L-6633', 'route_deviation', 'critical', 'Route deviation detected',
   'Vehicle left the planned corridor near Yelahanka and is 5.4 km off the approved route.', now() - interval '24 minutes'),
  ('KA-04-L-6633', 'fuel', 'critical', 'Low fuel level',
   'Fuel level dropped below 25% while 14 km from the next planned stop.', now() - interval '12 minutes'),
  ('KA-04-L-6633', 'health', 'warning', 'Engine running hot',
   'Engine temperature has been above 105 degrees C for 6 consecutive readings.', now() - interval '9 minutes'),
  ('KA-03-N-1188', 'health', 'warning', 'Health score degraded',
   'Predictive maintenance model flagged accelerated brake wear based on the last 300 km of telemetry.', now() - interval '3 hours'),
  ('KA-03-N-1188', 'maintenance', 'warning', 'Service overdue',
   'Scheduled 200,000 km service is 850 km past the due odometer reading.', now() - interval '2 days'),
  ('KA-01-B-4477', 'delay', 'warning', 'Minor schedule slip',
   'East ring delivery is 10 minutes behind plan; recovery expected before the next stop.', now() - interval '40 minutes'),
  ('KA-05-G-3391', 'fuel', 'info', 'Fuel efficiency below target',
   'Last 50 km average efficiency is 12.4 km/l against a 14 km/l target.', now() - interval '55 minutes'),
  ('KA-51-T-9021', 'maintenance', 'info', 'Service due soon',
   'Next scheduled service is due in 1,200 km.', now() - interval '5 hours'),
  ('KA-01-F-1204', 'delay', 'info', 'Cold chain on schedule',
   'Refrigerated unit holding at 4 degrees C; north loop running 7 minutes behind plan.', now() - interval '70 minutes')
) AS a(code, type, severity, title, message, created_at)
JOIN vehicles v ON v.code = a.code
WHERE NOT EXISTS (SELECT 1 FROM alerts);

INSERT INTO maintenance_records (vehicle_id, service_type, description, odometer_km, serviced_at, scheduled_for, status)
SELECT v.id, m.service_type, m.description, m.odometer_km, m.serviced_at, m.scheduled_for, m.status
FROM (VALUES
  ('KA-01-F-1204', 'Oil change',           'Full synthetic oil and filter replacement.',        82000, now() - interval '30 days',  NULL,                       'completed'),
  ('KA-01-F-1204', 'Brake inspection',     'Pads measured at 70% remaining, no action needed.', 82000, now() - interval '30 days',  NULL,                       'completed'),
  ('KA-03-H-7712', 'Cooling system repair','Replaced thermostat and flushed coolant.',          154000, now() - interval '80 days', NULL,                       'completed'),
  ('KA-04-L-6633', 'Clutch overhaul',      'Clutch plate and pressure plate replacement.',      179000, now() - interval '150 days',NULL,                       'completed'),
  ('KA-03-N-1188', 'Brake pad replacement','Front and rear pads replaced.',                     209000, now() - interval '55 days', NULL,                       'completed'),
  ('KA-05-G-3391', 'Tyre rotation',        'Rotated all four tyres, alignment checked.',        60000,  now() - interval '20 days', NULL,                       'completed'),
  ('KA-02-Q-8890', 'First service',        'Standard 30,000 km inspection, all clear.',         32000,  now() - interval '10 days', NULL,                       'completed'),
  ('KA-03-N-1188', 'Full service',         '200,000 km major service - overdue.',               210000, NULL, now() - interval '4 days',                            'overdue'),
  ('KA-04-L-6633', 'Engine diagnostic',    'Investigate sustained high engine temperature.',    187500, NULL, now() + interval '2 days',                            'scheduled'),
  ('KA-51-T-9021', 'Oil change',           'Scheduled 145,000 km service.',                     145000, NULL, now() + interval '12 days',                           'scheduled'),
  ('KA-05-G-3391', 'Brake inspection',     'Scheduled 125,000 km brake check.',                 122000, NULL, now() + interval '18 days',                           'scheduled'),
  ('KA-01-F-1204', 'Reefer unit service',  'Refrigeration unit filter and gas check.',          86000,  NULL, now() + interval '25 days',                           'scheduled'),
  ('KA-09-K-2245', 'Transmission check',   'Scheduled gearbox fluid replacement.',              99000,  NULL, now() + interval '32 days',                           'scheduled'),
  ('KA-02-S-3360', 'First service',        'Scheduled 40,000 km inspection.',                   42000,  NULL, now() + interval '40 days',                           'scheduled')
) AS m(code, service_type, description, odometer_km, serviced_at, scheduled_for, status)
JOIN vehicles v ON v.code = m.code
WHERE NOT EXISTS (SELECT 1 FROM maintenance_records);
