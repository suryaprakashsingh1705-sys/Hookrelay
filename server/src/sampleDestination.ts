import express from 'express';

const app = express();
app.use(express.json());

let shouldFail = false;

app.post('/toggle-fail', (_req, res) => {
  shouldFail = !shouldFail;
  res.json({ shouldFail });
});

app.all('/webhook', (req, res) => {
  const eventId = req.get('x-hookrelay-event-id');
  const attempt = req.get('x-hookrelay-attempt');
  console.log(`[SampleDestination] Received ${req.method} /webhook`, {
    eventId,
    attempt,
    body: req.body,
  });

  if (shouldFail) {
    res.status(503).json({ ok: false, message: 'Simulated temporary outage' });
    return;
  }

  res.status(200).json({ ok: true, receivedAt: new Date().toISOString() });
});

const port = Number(process.env.SAMPLE_DEST_PORT || 5050);
app.listen(port, () => {
  console.log(`Sample destination server listening on http://localhost:${port}/webhook`);
  console.log(`POST http://localhost:${port}/toggle-fail to simulate 503 outages for retry testing.`);
});
