# Camel reference photos used for measurement (not committed; fetched from Wikimedia Commons)

Used only to measure proportions and landmarks. Check each file page for its licence before showing a photo publicly.

- Domestic Dromedary Merzouga.jpg (side view on plain background; silhouette and landmark source; author Bjørn Christian Tørrissen)
- Dromedary Camel (camelus dromedarius).jpg (head profile, eye/ear/lip shapes)
- Dromedary camel at Lehigh Valley Zoo.JPG (head profile, closed mouth)
- 07. Camel Profile, near Silverton, NSW, 07.07.2007.jpg (front three-quarter)
- Camelus dromedarius in Nuweiba.jpg (standing, near-side three-quarter)
- Camel striking a pose (6795892068).jpg, Camel Bahrain.jpg, Dromedario en el zoológico.jpg (frontal face)

Pipeline: `tools/measure.sh` rebuilds the clay (camel_loft.py + camel_head.py + camel_body.py), renders orthographic
silhouettes (camel_sil.py) and compares them with the photo silhouette and landmarks (camel_compare.py).
Bloodshot clay renders: `tools/bloodshot/camel_clay.blood` loads `_clay/loft.glb`.
