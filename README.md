LayerBuilt Shop

The in-house shop app for LayerBuilt Labs LLC, a 3D printing business. It runs in the browser on iPhone, iPad and desktop.

What it does
Quotes and jobs: price a print, take a down payment, track it to pickup
Prints: queue, print history, problems and printer upkeep reminders
Register: sales, receipts, barcode scanning, price labels and gift cards
People: customers and follow-ups
Stock: filament, supplies and finished products
Books: money in and out, sales tax, mileage and month-end close
CAD: adjustable 3D designs, print checks and export for the slicer
Staff: PIN sign-in for owner, manager and counter
Put it online
Upload all the app files to the top level of this repository.
Go to Settings > Pages and choose Deploy from a branch.
Pick main and / (root), then save.
Wait about two minutes and open the address GitHub shows.
In Safari, tap Share > Add to Home Screen, and always open the app from that icon.
Update it
In the app, go to All tools > Back up now.
Here, choose Add file > Upload files, add every file from the new version, and commit.
Wait about two minutes, then close and reopen the app on each device.
Check the version on the Home screen, then run All tools > App check.

Don't edit index.html by hand. The browser only runs the exact code that shipped, so one changed letter can stop the app from starting.

Files
File	What it is
index.html	The app
studio.js	Turns design ideas into 3D models, checks and prices them
cad.js, cad-engine.js, cad-solid.js	CAD tools and 3D engines
cad-starters.jpg, cad-starters2.jpg	Pictures of the starter designs
scan.js	Reads barcodes and QR codes
qr.js	Makes QR codes
vendor.js	3D engine and fonts for studio.js
sw.js	Lets the app open offline
icon.png, manifest.webmanifest	Home Screen icon and name
LICENSES.txt	Licenses for the open-source parts
Privacy
Shop data is stored on the device, not in this repository.
Never upload a backup file, a key or a token here.
Sync is optional and uses a separate, private repository.
License

Copyright 2026 LayerBuilt Labs LLC. All rights reserved.

The open-source parts keep their own licenses, listed in LICENSES.txt. Keep that file with the app.
