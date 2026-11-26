// Official support entry points; contact details remain editable in every record.
export const brands:Record<string,{url:string;phone:string;email:string}>={
 LG:{url:'https://www.lg.com/in/support',phone:'',email:''},Samsung:{url:'https://www.samsung.com/in/support/',phone:'',email:''},Daikin:{url:'https://www.daikinindia.com/contact-us',phone:'',email:''},Voltas:{url:'https://www.voltas.com/',phone:'',email:''},Bosch:{url:'https://www.bosch-home.in/customer-service',phone:'',email:''},Whirlpool:{url:'https://www.whirlpoolindia.com/',phone:'',email:''},Kent:{url:'https://www.kent.co.in/customer-support',phone:'',email:''},Aquaguard:{url:'https://www.eurekaforbes.com/',phone:'',email:''},Sony:{url:'https://www.sony.co.in/electronics/support',phone:'',email:''},Apple:{url:'https://support.apple.com/en-in',phone:'',email:''}
};
export function brandSupport(brand:string) {return Object.entries(brands).find(([key])=>key.toLowerCase()===brand.toLowerCase())?.[1];}
