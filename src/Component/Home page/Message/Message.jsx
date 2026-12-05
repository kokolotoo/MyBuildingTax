

const Message = ({houseMenager, cashier, cash}) => {
  
  return (
    <div>
          <fieldset >
              <legend>Домоуправител</legend>
              <section style={{ textAlign: 'center', padding: '0.3em' }}>
                  <b style={{ color: 'red' }}>{houseMenager.name}</b>
                  <p>телефон: <b style={{ color: 'red' }}>{houseMenager.phone}</b></p>
                  <p>апартамент: <b style={{ color: 'red' }}>{houseMenager.apartment}</b></p>
              </section>
          </fieldset>
          <fieldset >
              <legend>Касиер</legend>
              <section style={{ textAlign: 'center', padding: '0.3em' }}>
                  <b style={{ color: 'red' }}>{cashier.name}</b>
                  <p>телефон: <b style={{ color: 'red' }}>{cashier.phone}</b></p>
                  <p>апартамент: <b style={{ color: 'red' }}>{cashier.apartment}</b></p>
              </section>
          </fieldset>

      <h4>Налични пари: € <b>{Number(cash).toFixed(2)}</b></h4>
    </div>
  )
}

export default Message
