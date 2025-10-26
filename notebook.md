```python
#
```


```python
import pandas as pd
import regex as re
import os
from pathlib import Path
import json
```


```python
original_file_size = os.path.getsize('./ts-ast-cli/output/script_tsx.json')

```


```python
with open('./ts-ast-cli/output/script_tsx.json', encoding='utf-8') as f:
    some_text = f.read()
    data = json.loads(some_text)

df = pd.DataFrame(data['nodes'])
df = df.drop(columns={'properties'}).reset_index(drop=True)
new_nodes = df.to_dict(orient='records')
data['nodes'] = new_nodes

with open('./ts-ast-cli/output/new_script_tsx.json', mode='w', encoding='utf-8') as f:
    f.write(json.dumps(data, ensure_ascii=False))


new_file_size = os.path.getsize('./ts-ast-cli/output/new_script_tsx.json')

print(original_file_size, new_file_size)
```

    18999417 59053
    


```python

```
