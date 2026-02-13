import BasicDemo from './components/BasicDemo';
import MutationDemo from './components/MutationDemo';
import BatchDemo from './components/BatchDemo';
import OfflineDemo from './components/OfflineDemo';
import GraphQLDemo from './components/GraphQLDemo';
import './App.css';

function App() {
  return (
    <div className="App">
      <header>
        <h1>react-axios-client Demo</h1>
        <p>Showcasing multiple client instances and advanced data fetching features.</p>
      </header>
      
      <main>
        <section>
          <h2>Basic & Multiple Instances</h2>
          <BasicDemo />
        </section>

        <section style={{ marginTop: '3rem' }}>
          <h2>Mutations</h2>
          <MutationDemo />
        </section>

        <section style={{ marginTop: '3rem' }}>
          <h2>Request Batching</h2>
          <BatchDemo />
        </section>

        <div className="demo-grid" style={{ marginTop: '3rem' }}>
          <OfflineDemo />
          <GraphQLDemo />
        </div>
      </main>

      <footer style={{ marginTop: '4rem', padding: '2rem', borderTop: '1px solid #333', color: '#666' }}>
        Built with react-axios-client
      </footer>
    </div>
  );
}

export default App;
