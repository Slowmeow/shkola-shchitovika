"""Invariant checks for reviewed batches. No network or original PDFs required."""
import copy
import json
import tempfile
import unittest
from pathlib import Path

from import_catalog import ROOT, check_page, load_js, merge, lookup, validate_url, validate_pdf


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.items = load_js(ROOT/'js/product-data.js')[1]
        self.series = load_js(ROOT/'js/series-papers.js')[1]
        self.products = {p['art']:p for p in self.items}
        self.papers = {p['url']:p for p in self.series}

    def apply(self,batch):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder/'batch.json').write_text(json.dumps(batch),'utf8')
            merge(folder, self.products, self.papers, {}, {})

    def test_links(self):
        self.assertEqual(len(self.items),len(self.products))
        self.assertEqual(len(self.series),len(self.papers))
        self.assertGreaterEqual(len(self.items),2374)
        for obj in self.items:
            validate_url(obj['link'])
            if obj.get('stepURL'):
                validate_url(obj['stepURL'])
            for _,url in obj['docs']:
                check_page(url,self.papers)
            if obj['art']!='mb24-36b':
                self.assertTrue(any(lookup(u) in self.papers for _,u in obj['docs']),obj['art'])

    def test_replay(self):
        self.apply(dict(products=[copy.deepcopy(self.products['221-413'])],papers=[]))
        self.assertEqual(len(self.items),len(self.products))

    def test_conflicts(self):
        clash=copy.deepcopy(self.products['221-413'])
        clash['spec'][0][1]='100'
        with self.assertRaises(ValueError):
            self.apply(dict(products=[clash],papers=[]))
        with self.assertRaises(ValueError):
            self.apply(dict(products=[],papers=[],updates={'221-413':{'spec':[['Гнёзд','100']]}}))

    def test_wrong_document(self):
        link=self.series[0]['url']
        for frag in ['#page=0','#page=99999','#page=wrong']:
            with self.assertRaises(ValueError):
                check_page(link+frag,self.papers)
        with self.assertRaises(ValueError):
            validate_pdf(b'<html>Unavailable</html>',self.series[0])
        with self.assertRaises(ValueError):
            self.apply(dict(products=[],papers=[dict(file='../outside.pdf')]))
        with self.assertRaises(ValueError):
            validate_url('file:///not-a-source')


if __name__ == '__main__':
    unittest.main()
